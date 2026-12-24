import { expect, type Page } from "@playwright/test";

/** Shared wizard navigation and authentication controls. */
export class WizardShellPage {
  private freshConfigRouteInstalled = false;

  constructor(private readonly page: Page) {}

  async goto(options: { freshConfig?: boolean } = {}) {
    const { freshConfig = true } = options;
    if (freshConfig && !this.freshConfigRouteInstalled) {
      await this.page.route("**/api/v1/config", (route) => {
        if (route.request().method() === "GET") {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              global: {},
              certificates: {},
              cloudInfra: {},
            }),
          });
        }
        return route.continue();
      });
      this.freshConfigRouteInstalled = true;
    } else if (!freshConfig && this.freshConfigRouteInstalled) {
      await this.page.unroute("**/api/v1/config");
      this.freshConfigRouteInstalled = false;
    }
    await this.page.goto("/wizard");
    await this.page.waitForLoadState("networkidle");
  }

  async login(password: string) {
    await this.page.fill("#login-password", password);
    await this.page.getByRole("button", { name: "Sign in" }).click();
  }

  async changePassword(newPassword: string) {
    await this.page.locator("#new-password").click();
    await this.page.locator("#new-password").pressSequentially(newPassword);
    await this.page.locator("#confirm-password").click();
    await this.page.locator("#confirm-password").pressSequentially(newPassword);
    await this.page.waitForTimeout(300); // Password strength state is debounced.
    await this.page.getByRole("button", { name: "Change password" }).click();
  }

  async clickGetStarted() {
    await this.page.getByRole("button", { name: "Get started" }).click();
  }

  async selectFlavor(title: string) {
    const selected = this.page.getByRole("button", {
      name: new RegExp(`^Selected\\s+${title}\\b`),
    });
    if (await selected.isVisible().catch(() => false)) return;

    await this.page
      .getByRole("button", {
        name: new RegExp(`^Click to select\\s+${title}\\b`),
      })
      .click();
    await expect(selected).toBeVisible();
  }

  async clickNext() {
    const next = this.page.getByRole("button", { name: "Next" });
    const cont = this.page.getByRole("button", { name: "Continue" });
    if (await cont.isVisible({ timeout: 1000 }).catch(() => false)) {
      await cont.click();
    } else {
      await next.click();
    }
    await this.page.waitForTimeout(500); // The wizard transitions between sub-steps.
  }

  async navigateToSubStep(label: string) {
    await this.page.getByText(label, { exact: true }).click();
    await this.page.waitForTimeout(500); // The sub-step content transition is animated.
  }

  async clickBack() {
    await this.page.getByRole("button", { name: "Back" }).click();
  }
}
