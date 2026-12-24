import type { Page } from "@playwright/test";

export class VmaasPage {
  constructor(private readonly page: Page) {}

  async enableGpuPassthrough() {
    const checkbox = this.page.locator("#enable-gpu");
    if (!(await checkbox.isChecked())) await checkbox.click();
  }
}
