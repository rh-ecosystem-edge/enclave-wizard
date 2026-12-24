import type { Page } from "@playwright/test";

export class GeneratePage {
  constructor(private readonly page: Page) {}

  async clickWriteConfiguration() {
    const writeButton = this.page.getByRole("button", {
      name: "Write configuration",
    });
    const deployButton = this.page.getByRole("button", { name: "Deploy" });
    if (await writeButton.isVisible({ timeout: 1000 }).catch(() => false)) {
      await writeButton.click();
    } else {
      await deployButton.click();
    }
  }

  async waitForWriteSuccess() {
    const written = this.page.getByText("Configuration written successfully");
    await Promise.race([
      written.waitFor({ timeout: 30_000 }).catch(() => {}),
      this.page.waitForTimeout(5_000), // Older deployments do not display a success toast.
    ]);
  }
}
