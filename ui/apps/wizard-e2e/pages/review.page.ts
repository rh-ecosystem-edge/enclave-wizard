import { readFile } from "node:fs/promises";
import type { Download, Page } from "@playwright/test";

export class ReviewPage {
  constructor(private readonly page: Page) {}

  async getYamlContent(tab: string): Promise<string> {
    await this.page.getByRole("tab", { name: tab }).click();
    const editor = this.page.locator(".cm-content");
    await editor.waitFor();
    const fullDocument = await editor.evaluate((el) => {
      const container = el.closest(".cm-editor")?.parentElement as
        | (HTMLElement & { getYamlDocument?: () => string })
        | null;
      if (typeof container?.getYamlDocument === "function") {
        return container.getYamlDocument();
      }
      const cmEl = el as unknown as {
        cmTile?: {
          root?: { view?: { state?: { doc?: { toString(): string } } } };
        };
        cmView?: { view?: { state?: { doc?: { toString(): string } } } };
      };
      const view = cmEl.cmTile?.root?.view ?? cmEl.cmView?.view;
      return view?.state?.doc?.toString() ?? null;
    });
    return fullDocument ?? (await editor.textContent()) ?? "";
  }

  async clickValidate() {
    await this.page.getByRole("button", { name: "Validate" }).click();
    await this.page.waitForSelector('[class*="alert"]', { timeout: 30_000 });
  }

  async clickCopyAll() {
    await this.page.getByRole("button", { name: "Copy all" }).click();
  }

  async clickDownloadFiles() {
    await this.page.getByRole("button", { name: "Download files" }).click();
  }

  async downloadConfigFiles(): Promise<
    Map<string, { download: Download; content: string }>
  > {
    const results = new Map<string, { download: Download; content: string }>();
    const downloads: Download[] = [];
    const collectDownloads = (download: Download) => downloads.push(download);
    this.page.on("download", collectDownloads);
    await this.clickDownloadFiles();
    await this.page.waitForTimeout(1_000); // The UI starts several downloads in succession.
    this.page.removeListener("download", collectDownloads);

    for (const download of downloads) {
      const path = await download.path();
      if (path) {
        results.set(download.suggestedFilename(), {
          download,
          content: await readFile(path, "utf-8"),
        });
      }
    }
    return results;
  }

  async isValidationSuccess(): Promise<boolean> {
    return this.page
      .getByText("Configuration is valid")
      .isVisible({ timeout: 5_000 });
  }
}
