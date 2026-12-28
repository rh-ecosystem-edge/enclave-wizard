import type React from "react";
import { createContext, useContext, useReducer } from "react";
import type { Experience } from "./experiences.ts";
import { FALLBACK_EXPERIENCES, mergeExperiencePlugins } from "./experiences.ts";
import { FLAVORS, type FlavorId, getFlavorPlugins } from "./flavors.ts";
import {
  DEFAULT_OSAC_NETWORKING,
  nicoNetworking,
  usesNicoDefaults,
} from "./osacNetworkingValidation.ts";
import { BARE_METAL_INVENTORY_FIELDS } from "./steps/osac/bareMetalProvisioning.ts";

function deriveFlavorsFromPlugins(enabledPlugins: string[]): Set<FlavorId> {
  const enabled = new Set(enabledPlugins);
  const result = new Set<FlavorId>();
  for (const flavor of FLAVORS) {
    const required = getFlavorPlugins(flavor, FALLBACK_EXPERIENCES);
    if (required.length > 0 && required.every((p) => enabled.has(p))) {
      result.add(flavor.id);
    }
  }
  return result;
}

export interface ValidationError {
  field: string;
  message: string;
}

interface ConfigData {
  global?: Record<string, unknown>;
  certificates?: Record<string, unknown>;
  cloudInfra?: Record<string, unknown>;
}

export interface WizardState {
  currentStep: number;
  selectedFlavors: Set<FlavorId>;
  configData: ConfigData;
  validationErrors: ValidationError[];
  showValidation: boolean;
  schema: unknown | null;
  plugins: unknown[];
}

export type WizardAction =
  | { type: "SET_STEP"; step: number }
  | { type: "TOGGLE_FLAVOR"; flavor: FlavorId; experiences?: Experience[] }
  | { type: "SET_FIELD"; path: string; value: unknown }
  | { type: "SET_SCHEMA"; schema: unknown }
  | { type: "SET_PLUGINS"; plugins: unknown[] }
  | { type: "SET_VALIDATION_ERRORS"; errors: ValidationError[] }
  | { type: "SET_SHOW_VALIDATION"; show: boolean }
  | { type: "LOAD_CONFIG"; config: ConfigData };

export const initialWizardState: WizardState = {
  currentStep: 0,
  selectedFlavors: new Set(),
  configData: {},
  validationErrors: [],
  showValidation: false,
  schema: null,
  plugins: [],
};

function setNestedField(
  obj: Record<string, unknown>,
  keys: string[],
  value: unknown,
): Record<string, unknown> {
  if (keys.length === 0) return obj;
  if (keys.length === 1) {
    return { ...obj, [keys[0]]: value };
  }
  const [head, ...rest] = keys;
  const child = (obj[head] as Record<string, unknown>) ?? {};
  return { ...obj, [head]: setNestedField({ ...child }, rest, value) };
}

function toggleFlavor(flavors: Set<FlavorId>, id: FlavorId): Set<FlavorId> {
  const next = new Set(flavors);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

export function wizardReducer(
  state: WizardState,
  action: WizardAction,
): WizardState {
  switch (action.type) {
    case "SET_STEP":
      return { ...state, currentStep: action.step };
    case "TOGGLE_FLAVOR": {
      const nextFlavors = toggleFlavor(state.selectedFlavors, action.flavor);

      // Plugins owned by any flavor — must not be deleted via an unselected
      // sibling flavor when they are still required by a selected one
      // (caas/vmaas/bmaas share trust-manager, rhbk, aap, amq-streams, osac).
      const allFlavorPlugins = new Set<string>();
      for (const f of FLAVORS) {
        for (const p of getFlavorPlugins(f, action.experiences)) {
          allFlavorPlugins.add(p);
        }
      }

      const existingPlugins =
        ((
          (state.configData as Record<string, unknown>).global as
            | Record<string, unknown>
            | undefined
        )?.enabled_plugins as string[]) ?? [];
      const allPlugins = new Set(
        existingPlugins.filter((p) => !allFlavorPlugins.has(p)),
      );
      const selected = FLAVORS.filter((f) => nextFlavors.has(f.id));
      for (const p of mergeExperiencePlugins(
        selected.map((f) => f.experienceId),
        action.experiences,
      )) {
        allPlugins.add(p);
      }
      const profilesList = selected.map((f) => f.id);

      let updated = setNestedField(
        { ...state.configData } as Record<string, unknown>,
        ["global", "enabled_plugins"],
        [...allPlugins],
      );
      // Prefer osacProfilesList only; never write legacy osacProfile / development.
      updated = setNestedField(updated, ["global", "osacProfile"], undefined);
      updated = setNestedField(
        updated,
        ["global", "osacProfilesList"],
        profilesList.length > 0 ? profilesList : undefined,
      );
      if (usesNicoDefaults(state.configData.global ?? {})) {
        updated = setNestedField(
          updated,
          ["global", "osacNetworking"],
          nextFlavors.has("bmaas")
            ? nicoNetworking({ osacProfilesList: profilesList })
            : DEFAULT_OSAC_NETWORKING,
        );
      }
      // Bare-metal inventory UI is BMaaS-only; clear stale backends on deselect.
      if (!nextFlavors.has("bmaas")) {
        for (const field of BARE_METAL_INVENTORY_FIELDS) {
          updated = setNestedField(updated, ["global", field], undefined);
        }
      }
      return {
        ...state,
        selectedFlavors: nextFlavors,
        configData: updated as ConfigData,
      };
    }
    case "SET_FIELD": {
      const keys = action.path.split(".");
      const configData = setNestedField(
        { ...state.configData } as Record<string, unknown>,
        keys,
        action.value,
      ) as ConfigData;
      return { ...state, configData };
    }
    case "SET_SCHEMA":
      return { ...state, schema: action.schema };
    case "SET_PLUGINS":
      return { ...state, plugins: action.plugins };
    case "SET_VALIDATION_ERRORS":
      return { ...state, validationErrors: action.errors };
    case "SET_SHOW_VALIDATION":
      return { ...state, showValidation: action.show };
    case "LOAD_CONFIG": {
      const global = action.config.global as
        | Record<string, unknown>
        | undefined;
      const profiles = global?.osacProfilesList;
      const knownIds = new Set(FLAVORS.map((f) => f.id));
      let derivedFlavors: Set<FlavorId>;
      if (Array.isArray(profiles) && profiles.length > 0) {
        // Prefer explicit OSAC profile IDs — shared experience plugins can no
        // longer distinguish caas/vmaas/bmaas via enabled_plugins alone.
        derivedFlavors = new Set(
          profiles.filter(
            (id): id is FlavorId =>
              typeof id === "string" && knownIds.has(id as FlavorId),
          ),
        );
      } else {
        const loadedPlugins = global?.enabled_plugins as string[] | undefined;
        derivedFlavors = loadedPlugins?.length
          ? deriveFlavorsFromPlugins(loadedPlugins)
          : state.selectedFlavors;
      }
      return {
        ...state,
        configData: action.config,
        selectedFlavors: derivedFlavors,
      };
    }
    default:
      return state;
  }
}

interface WizardContextValue {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
}

const WizardContext = createContext<WizardContextValue | null>(null);

export const WizardProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, dispatch] = useReducer(wizardReducer, initialWizardState);
  return (
    <WizardContext.Provider value={{ state, dispatch }}>
      {children}
    </WizardContext.Provider>
  );
};

export function useWizard(): WizardContextValue {
  const context = useContext(WizardContext);
  if (context === null) {
    throw new Error("useWizard must be used within a WizardProvider.");
  }
  return context;
}
