import { test as base, expect } from "@playwright/test";
import { CaasPage } from "../pages/caas.page";
import { GeneratePage } from "../pages/generate.page";
import { HubClusterPage } from "../pages/hub-cluster.page";
import { LandingZonePage } from "../pages/landing-zone.page";
import { OsacPlatformPage } from "../pages/osac-platform.page";
import { ProvisionPage } from "../pages/provision.page";
import { ReviewPage } from "../pages/review.page";
import { StoragePage } from "../pages/storage.page";
import { VmaasPage } from "../pages/vmaas.page";
import { WizardShellPage } from "../pages/wizard-shell.page";

export interface WizardPages {
  shell: WizardShellPage;
  landingZone: LandingZonePage;
  storage: StoragePage;
  hubCluster: HubClusterPage;
  osac: OsacPlatformPage;
  vmaas: VmaasPage;
  caas: CaasPage;
  review: ReviewPage;
  generate: GeneratePage;
  provision: ProvisionPage;
}

export const test = base.extend<{ wizard: WizardPages }>({
  wizard: async ({ page }, use) => {
    await use({
      shell: new WizardShellPage(page),
      landingZone: new LandingZonePage(page),
      storage: new StoragePage(page),
      hubCluster: new HubClusterPage(page),
      osac: new OsacPlatformPage(page),
      vmaas: new VmaasPage(page),
      caas: new CaasPage(page),
      review: new ReviewPage(page),
      generate: new GeneratePage(page),
      provision: new ProvisionPage(page),
    });
  },
});

export { expect };
