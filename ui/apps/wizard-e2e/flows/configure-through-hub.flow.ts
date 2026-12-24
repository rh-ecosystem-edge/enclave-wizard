import type { WizardPages } from "../fixtures/wizard.fixture";
import type {
  HubClusterConfig,
  LandingZoneConfig,
  StorageConfig,
} from "../pages/types";

export interface ConfigureThroughHubInput {
  flavors: string[];
  landingZone: LandingZoneConfig;
  storage: StorageConfig;
  hubCluster: HubClusterConfig;
}

/** Completes the common wizard path through the OSAC Platform step. */
export async function configureThroughHub(
  wizard: WizardPages,
  input: ConfigureThroughHubInput,
) {
  await wizard.shell.goto();
  await wizard.shell.clickGetStarted();
  for (const flavor of input.flavors) await wizard.shell.selectFlavor(flavor);
  await wizard.shell.clickNext();
  await wizard.landingZone.fill(input.landingZone);
  await wizard.shell.clickNext();
  await wizard.storage.fill(input.storage);
  await wizard.shell.clickNext();
  await wizard.hubCluster.fill(input.hubCluster);
  await wizard.shell.clickNext();
}
