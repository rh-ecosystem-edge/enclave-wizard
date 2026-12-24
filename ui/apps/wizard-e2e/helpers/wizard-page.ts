import type { Download, Page } from "@playwright/test";
import { CaasPage } from "../pages/caas.page";
import { GeneratePage } from "../pages/generate.page";
import { HubClusterPage } from "../pages/hub-cluster.page";
import { LandingZonePage } from "../pages/landing-zone.page";
import { OsacPlatformPage } from "../pages/osac-platform.page";
import { ProvisionPage } from "../pages/provision.page";
import { ReviewPage } from "../pages/review.page";
import { StoragePage } from "../pages/storage.page";
import type {
  BareMetalProvisioningProvider,
  CaasConfig,
  HubClusterConfig,
  LandingZoneConfig,
  OsacConfig,
  OsacNetboxConfig,
  StorageConfig,
} from "../pages/types";
import { VmaasPage } from "../pages/vmaas.page";
import { WizardShellPage } from "../pages/wizard-shell.page";

export type {
  BareMetalProvisioningProvider,
  CaasConfig,
  HostEntry,
  HubClusterConfig,
  LandingZoneConfig,
  OsacConfig,
  OsacNetboxConfig,
  OsacNetrisConfig,
  StorageConfig,
} from "../pages/types";

/**
 * Backward-compatible facade for callers that import `helpers/wizard-page`.
 *
 * New tests should use focused objects in `pages/` via a fixture or flow. This
 * facade remains so existing specs and external consumers retain their API.
 */
export class WizardPage {
  private readonly shell: WizardShellPage;
  private readonly landingZone: LandingZonePage;
  private readonly storage: StoragePage;
  private readonly hubCluster: HubClusterPage;
  private readonly osac: OsacPlatformPage;
  private readonly vmaas: VmaasPage;
  private readonly caas: CaasPage;
  private readonly review: ReviewPage;
  private readonly generate: GeneratePage;
  private readonly provision: ProvisionPage;

  constructor(page: Page) {
    this.shell = new WizardShellPage(page);
    this.landingZone = new LandingZonePage(page);
    this.storage = new StoragePage(page);
    this.hubCluster = new HubClusterPage(page);
    this.osac = new OsacPlatformPage(page);
    this.vmaas = new VmaasPage(page);
    this.caas = new CaasPage(page);
    this.review = new ReviewPage(page);
    this.generate = new GeneratePage(page);
    this.provision = new ProvisionPage(page);
  }

  async goto(options: { freshConfig?: boolean } = {}) {
    await this.shell.goto(options);
  }

  async login(password: string) {
    await this.shell.login(password);
  }

  async changePassword(newPassword: string) {
    await this.shell.changePassword(newPassword);
  }

  async clickGetStarted() {
    await this.shell.clickGetStarted();
  }

  async selectFlavor(title: string) {
    await this.shell.selectFlavor(title);
  }

  async clickNext() {
    await this.shell.clickNext();
  }

  async navigateToSubStep(label: string) {
    await this.shell.navigateToSubStep(label);
  }

  async clickBack() {
    await this.shell.clickBack();
  }

  async fillLandingZone(config: LandingZoneConfig) {
    await this.landingZone.fill(config);
  }

  async fillStorage(config: StorageConfig) {
    await this.storage.fill(config);
  }

  async fillHubCluster(config: HubClusterConfig) {
    await this.hubCluster.fill(config);
  }

  async enableGpuPassthrough() {
    await this.vmaas.enableGpuPassthrough();
  }

  async fillCaas(config: CaasConfig) {
    await this.caas.fill(config);
  }

  async fillOsac(config: OsacConfig) {
    await this.osac.fill(config);
  }

  async selectFabricManager(manager: "none" | "netris") {
    await this.osac.selectFabricManager(manager);
  }

  async selectInventoryBackend(backend: BareMetalProvisioningProvider) {
    await this.osac.selectInventoryBackend(backend);
  }

  async fillNetbox(config: OsacNetboxConfig) {
    await this.osac.fillNetbox(config);
  }

  async getYamlContent(tab: string): Promise<string> {
    return this.review.getYamlContent(tab);
  }

  async clickValidate() {
    await this.review.clickValidate();
  }

  async clickCopyAll() {
    await this.review.clickCopyAll();
  }

  async clickDownloadFiles() {
    await this.review.clickDownloadFiles();
  }

  async downloadConfigFiles(): Promise<
    Map<string, { download: Download; content: string }>
  > {
    return this.review.downloadConfigFiles();
  }

  async isValidationSuccess(): Promise<boolean> {
    return this.review.isValidationSuccess();
  }

  async clickWriteConfiguration() {
    await this.generate.clickWriteConfiguration();
  }

  async waitForWriteSuccess() {
    await this.generate.waitForWriteSuccess();
  }

  async clickProvision() {
    await this.provision.clickProvision();
  }

  async getProvisionStatusFromPage(): Promise<string> {
    return this.provision.getStatus();
  }
}
