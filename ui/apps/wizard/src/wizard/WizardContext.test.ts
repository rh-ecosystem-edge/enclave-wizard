import { describe, expect, it } from "vitest";
import { FALLBACK_EXPERIENCES } from "./experiences.ts";
import { initialWizardState, wizardReducer } from "./WizardContext.tsx";

describe("wizardReducer", () => {
  it("sets the current step", () => {
    const state = wizardReducer(initialWizardState, {
      type: "SET_STEP",
      step: 3,
    });
    expect(state.currentStep).toBe(3);
  });

  it("toggles a flavor on", () => {
    const state = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    expect(state.selectedFlavors.has("caas")).toBe(true);
    const global = state.configData.global as Record<string, unknown>;
    expect(global.osacProfilesList).toEqual(["caas"]);
    expect(global.osacProfile).toBeUndefined();
  });

  it("keeps shared OSAC plugins when only one flavor is selected", () => {
    let state = wizardReducer(initialWizardState, {
      type: "SET_FIELD",
      path: "global.enabled_plugins",
      value: ["lvms"],
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
      experiences: FALLBACK_EXPERIENCES,
    });
    const plugins = (state.configData.global as Record<string, unknown>)
      .enabled_plugins as string[];
    expect(plugins).toEqual(
      expect.arrayContaining([
        "lvms",
        "trust-manager",
        "rhbk",
        "aap",
        "cnv",
        "amq-streams",
        "osac",
      ]),
    );
    expect(plugins).not.toContain("authorino");
    expect(plugins).not.toContain("gpu-passthrough");
    const global = state.configData.global as Record<string, unknown>;
    expect(global.osacProfilesList).toEqual(["vmaas"]);
  });

  it("preserves extra live experience plugins beyond FALLBACK", () => {
    const liveExperiences = FALLBACK_EXPERIENCES.map((exp) =>
      exp.id === "vmaas"
        ? {
            ...exp,
            plugins: [...exp.plugins, { name: "custom-addon", order: 106 }],
          }
        : exp,
    );
    let state = wizardReducer(initialWizardState, {
      type: "SET_FIELD",
      path: "global.enabled_plugins",
      value: ["lvms"],
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
      experiences: liveExperiences,
    });
    const plugins = (state.configData.global as Record<string, unknown>)
      .enabled_plugins as string[];
    expect(plugins).toEqual(
      expect.arrayContaining([
        "lvms",
        "trust-manager",
        "rhbk",
        "aap",
        "cnv",
        "amq-streams",
        "osac",
        "custom-addon",
      ]),
    );
  });

  it("unions cnv for CaaS+VMaaS and drops cnv when VMaaS is deselected", () => {
    let state = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
      experiences: FALLBACK_EXPERIENCES,
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
      experiences: FALLBACK_EXPERIENCES,
    });
    let plugins = (state.configData.global as Record<string, unknown>)
      .enabled_plugins as string[];
    expect(plugins).toEqual([
      "trust-manager",
      "rhbk",
      "aap",
      "cnv",
      "amq-streams",
      "osac",
    ]);
    expect(
      (state.configData.global as Record<string, unknown>).osacProfilesList,
    ).toEqual(expect.arrayContaining(["caas", "vmaas"]));

    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "bmaas",
      experiences: FALLBACK_EXPERIENCES,
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
      experiences: FALLBACK_EXPERIENCES,
    });
    plugins = (state.configData.global as Record<string, unknown>)
      .enabled_plugins as string[];
    expect(plugins).not.toContain("cnv");
    expect(state.selectedFlavors.has("vmaas")).toBe(false);
    expect(
      (state.configData.global as Record<string, unknown>).osacProfilesList,
    ).toEqual(expect.arrayContaining(["caas", "bmaas"]));
  });

  it("orders cnv before amq-streams and osac for CaaS+VMaaS with orderless live API experiences", () => {
    const liveExperiences = [
      {
        id: "caas",
        name: "caas",
        description: "CaaS",
        plugins: [
          { name: "trust-manager" },
          { name: "rhbk" },
          { name: "aap" },
          { name: "amq-streams" },
          { name: "osac" },
        ],
      },
      {
        id: "vmaas",
        name: "vmaas",
        description: "VMaaS",
        plugins: [
          { name: "trust-manager" },
          { name: "rhbk" },
          { name: "aap" },
          { name: "cnv" },
          { name: "amq-streams" },
          { name: "osac" },
        ],
      },
    ];
    let state = wizardReducer(initialWizardState, {
      type: "SET_FIELD",
      path: "global.enabled_plugins",
      value: ["lvms"],
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
      experiences: liveExperiences,
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
      experiences: liveExperiences,
    });
    const plugins = (state.configData.global as Record<string, unknown>)
      .enabled_plugins as string[];
    expect(plugins).toEqual([
      "lvms",
      "trust-manager",
      "rhbk",
      "aap",
      "cnv",
      "amq-streams",
      "osac",
    ]);
  });

  it("toggles a flavor off", () => {
    let state = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    expect(state.selectedFlavors.has("caas")).toBe(false);
    const global = state.configData.global as Record<string, unknown>;
    expect(global.osacProfilesList).toBeUndefined();
    expect(global.osacProfile).toBeUndefined();
  });

  it("sets osacProfilesList from multiple flavors without development", () => {
    let state = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
    });
    const global = state.configData.global as Record<string, unknown>;
    expect(global.osacProfilesList).toEqual(
      expect.arrayContaining(["caas", "vmaas"]),
    );
    expect((global.osacProfilesList as string[]).length).toBe(2);
    expect(global.osacProfile).toBeUndefined();
  });

  it("allows clearing the last companion while CaaS remains", () => {
    let state = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
    });
    expect(state.selectedFlavors.has("caas")).toBe(true);
    expect(state.selectedFlavors.has("vmaas")).toBe(false);
  });

  it("allows CaaS + VMaaS and CaaS + BMaaS", () => {
    let withVmaas = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    withVmaas = wizardReducer(withVmaas, {
      type: "TOGGLE_FLAVOR",
      flavor: "vmaas",
    });
    expect([...withVmaas.selectedFlavors].sort()).toEqual(["caas", "vmaas"]);

    let withBmaas = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "caas",
    });
    withBmaas = wizardReducer(withBmaas, {
      type: "TOGGLE_FLAVOR",
      flavor: "bmaas",
    });
    expect([...withBmaas.selectedFlavors].sort()).toEqual(["bmaas", "caas"]);
  });

  it("clears bare-metal inventory fields when BMaaS is deselected", () => {
    let state = wizardReducer(initialWizardState, {
      type: "TOGGLE_FLAVOR",
      flavor: "bmaas",
    });
    state = wizardReducer(state, {
      type: "SET_FIELD",
      path: "global.osacNetboxEnabled",
      value: true,
    });
    state = wizardReducer(state, {
      type: "SET_FIELD",
      path: "global.osacNetboxUrl",
      value: "https://netbox.example",
    });
    state = wizardReducer(state, {
      type: "SET_FIELD",
      path: "global.osacNetboxTokenSource",
      value: "plaintext",
    });
    state = wizardReducer(state, {
      type: "TOGGLE_FLAVOR",
      flavor: "bmaas",
    });
    const global = state.configData.global as Record<string, unknown>;
    expect(state.selectedFlavors.has("bmaas")).toBe(false);
    expect(global.osacNetboxEnabled).toBeUndefined();
    expect(global.osacNetboxUrl).toBeUndefined();
    expect(global.osacNetboxTokenSource).toBeUndefined();
  });

  it("sets a top-level config field via dot path", () => {
    const state = wizardReducer(initialWizardState, {
      type: "SET_FIELD",
      path: "global.baseDomain",
      value: "enclave.example.com",
    });
    expect(state.configData.global?.baseDomain).toBe("enclave.example.com");
  });

  it("sets a nested config field via dot path", () => {
    const state = wizardReducer(initialWizardState, {
      type: "SET_FIELD",
      path: "global.quayBackendRGWConfiguration.hostname",
      value: "rgw.example.com",
    });
    expect(
      (
        state.configData.global?.quayBackendRGWConfiguration as
          | Record<string, unknown>
          | undefined
      )?.hostname,
    ).toBe("rgw.example.com");
  });

  it("preserves existing fields when setting a new one", () => {
    let state = wizardReducer(initialWizardState, {
      type: "SET_FIELD",
      path: "global.baseDomain",
      value: "example.com",
    });
    state = wizardReducer(state, {
      type: "SET_FIELD",
      path: "global.clusterName",
      value: "mgmt",
    });
    expect(state.configData.global?.baseDomain).toBe("example.com");
    expect(state.configData.global?.clusterName).toBe("mgmt");
  });

  it("loads a full config", () => {
    const config = {
      global: { baseDomain: "test.com", clusterName: "test" },
      certificates: {},
      cloudInfra: { discovery_hosts: [] },
    };
    const state = wizardReducer(initialWizardState, {
      type: "LOAD_CONFIG",
      config: config as never,
    });
    expect(state.configData.global?.baseDomain).toBe("test.com");
  });

  it("LOAD_CONFIG prefers osacProfilesList over shared enabled_plugins", () => {
    const sharedOsacPlugins = [
      "trust-manager",
      "rhbk",
      "aap",
      "amq-streams",
      "osac",
    ];
    const state = wizardReducer(initialWizardState, {
      type: "LOAD_CONFIG",
      config: {
        global: {
          osacProfilesList: ["caas", "bmaas"],
          enabled_plugins: sharedOsacPlugins,
        },
      } as never,
    });
    expect([...state.selectedFlavors].sort()).toEqual(["bmaas", "caas"]);
  });

  it("LOAD_CONFIG falls back to plugin inference when profiles are absent", () => {
    const state = wizardReducer(initialWizardState, {
      type: "LOAD_CONFIG",
      config: {
        global: {
          enabled_plugins: ["nvidia-gpu"],
        },
      } as never,
    });
    // gpu is not a caas/vmaas/bmaas flavor card — empty set from plugin inference
    expect(state.selectedFlavors.size).toBe(0);
  });

  it("sets validation errors", () => {
    const errors = [{ field: "global.baseDomain", message: "Required" }];
    const state = wizardReducer(initialWizardState, {
      type: "SET_VALIDATION_ERRORS",
      errors,
    });
    expect(state.validationErrors).toEqual(errors);
  });
});

it("drops NICo credentials and defaults when BMaaS is removed", () => {
  const enabled = wizardReducer(initialWizardState, {
    type: "TOGGLE_FLAVOR",
    flavor: "bmaas",
  });
  const configured = wizardReducer(enabled, {
    type: "SET_FIELD",
    path: "global",
    value: {
      osacNicoEnabled: true,
      osacNicoClientSecret: "example",
      osacNicoMachinePoolSelector: { pool: "east" },
      osacNetworking: {
        provisioningEnabled: false,
        fabricManager: "netris",
        k8sManager: "",
      },
    },
  });
  const { configData } = wizardReducer(configured, {
    type: "TOGGLE_FLAVOR",
    flavor: "bmaas",
  });
  const global = configData.global as Record<string, unknown>;
  expect(global.osacNicoEnabled).toBeUndefined();
  expect(global.osacNicoClientSecret).toBeUndefined();
  expect(global.osacNicoMachinePoolSelector).toBeUndefined();
  expect(global.osacNetworking).toEqual({ fabricManager: "", k8sManager: "" });
});
