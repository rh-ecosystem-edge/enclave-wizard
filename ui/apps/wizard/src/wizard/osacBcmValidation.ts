import {
  getOsacNetworking,
  isValidHttpsUrl,
} from "./osacNetworkingValidation.ts";

export interface FieldValidationError {
  path: string;
  label: string;
  message: string;
}

const NETBOX_TOKEN_SECRET_KEY_PATTERN = /^[A-Za-z0-9._-]+$/;
const HTTPS_URL_PATTERN = /^https:\/\//i;
const HTTP_OR_HTTPS_URL_PATTERN = /^https?:\/\//i;

export function validateOsacBcmFields(
  globalData: Record<string, unknown>,
  showValidation: boolean,
): FieldValidationError[] {
  if (!showValidation) return [];

  const bcmEnabled = globalData.osacBcmEnabled === true;
  if (!bcmEnabled) return [];

  const errors: FieldValidationError[] = [];
  const require = (field: string, label: string, message: string) => {
    const v = globalData[field];
    if (typeof v !== "string" || !v.trim()) {
      errors.push({ path: `global.${field}`, label, message });
    }
  };

  require("osacBcmUrl", "BCM API URL", "BCM API URL is required (https://…)");
  require("osacBcmCert", "BCM client certificate", "BCM client certificate (PEM) is required");
  require("osacBcmKey", "BCM client key", "BCM client private key (PEM) is required");
  require("osacBcmBmhNamespace", "BareMetalHost namespace", "Namespace for BareMetalHost CRs is required");

  const url = (globalData.osacBcmUrl as string) ?? "";
  if (url.trim() && !url.startsWith("https://")) {
    errors.push({
      path: "global.osacBcmUrl",
      label: "BCM API URL",
      message: "BCM API URL must start with https://",
    });
  }

  return errors;
}

export function validateOsacMetal3Fields(
  globalData: Record<string, unknown>,
  showValidation: boolean,
): FieldValidationError[] {
  if (!showValidation) return [];

  const metal3Enabled = globalData.osacMetal3Enabled === true;
  if (!metal3Enabled) return [];

  const errors: FieldValidationError[] = [];
  const ns = (globalData.osacMetal3Namespace as string) ?? "";
  if (!ns.trim()) {
    errors.push({
      path: "global.osacMetal3Namespace",
      label: "BareMetalHost namespace",
      message: "Namespace for BareMetalHost CRs is required",
    });
  }

  return errors;
}

export function validateOsacNetboxFields(
  globalData: Record<string, unknown>,
  showValidation: boolean,
): FieldValidationError[] {
  if (!showValidation) return [];

  const netboxEnabled = globalData.osacNetboxEnabled === true;
  if (!netboxEnabled) return [];

  const errors: FieldValidationError[] = [];
  const require = (field: string, label: string, message: string) => {
    const v = globalData[field];
    if (typeof v !== "string" || !v.trim()) {
      errors.push({ path: `global.${field}`, label, message });
    }
  };

  require("osacNetboxUrl", "NetBox API URL", "NetBox API URL is required");
  require("osacNetboxBmhNamespace", "BareMetalHost namespace", "Namespace for BareMetalHost CRs is required");

  const url =
    typeof globalData.osacNetboxUrl === "string"
      ? globalData.osacNetboxUrl.trim()
      : "";
  const allowInsecureHTTP = globalData.osacNetboxAllowInsecureHTTP === true;
  if (url) {
    if (allowInsecureHTTP) {
      if (!HTTP_OR_HTTPS_URL_PATTERN.test(url)) {
        errors.push({
          path: "global.osacNetboxUrl",
          label: "NetBox API URL",
          message: "NetBox API URL must start with http:// or https://",
        });
      }
    } else if (!HTTPS_URL_PATTERN.test(url)) {
      errors.push({
        path: "global.osacNetboxUrl",
        label: "NetBox API URL",
        message:
          "NetBox API URL must start with https:// (or enable allow insecure HTTP)",
      });
    }
  }

  const tokenValue =
    typeof globalData.osacNetboxTokenValue === "string"
      ? globalData.osacNetboxTokenValue.trim()
      : "";
  const tokenSecret =
    typeof globalData.osacNetboxTokenSecret === "string"
      ? globalData.osacNetboxTokenSecret.trim()
      : "";
  const tokenSecretKey =
    typeof globalData.osacNetboxTokenSecretKey === "string"
      ? globalData.osacNetboxTokenSecretKey.trim()
      : "";
  // Wizard-session only (stripped before write). Secret path may omit name/key
  // and use chart defaults; plaintext path must supply a token.
  const tokenSource =
    globalData.osacNetboxTokenSource === "plaintext" ||
    globalData.osacNetboxTokenSource === "secret"
      ? globalData.osacNetboxTokenSource
      : undefined;

  if (tokenSecretKey && !NETBOX_TOKEN_SECRET_KEY_PATTERN.test(tokenSecretKey)) {
    errors.push({
      path: "global.osacNetboxTokenSecretKey",
      label: "NetBox token Secret key",
      message: "Token Secret key must match ^[A-Za-z0-9._-]+$",
    });
  }

  if (tokenSource === "plaintext" && !tokenValue) {
    errors.push({
      path: "global.osacNetboxTokenValue",
      label: "NetBox API token",
      message: "API token is required when using a plaintext token",
    });
  }

  // External NetBox only: plaintext token XOR existing Secret name/key.
  if (tokenValue && (tokenSecret || tokenSecretKey)) {
    errors.push({
      path: "global.osacNetboxTokenValue",
      label: "NetBox API token",
      message:
        "Choose either a plaintext API token or an existing Secret name/key, not both",
    });
  }

  const profiles = globalData.osacProfilesList;
  const hasBmaas =
    Array.isArray(profiles) &&
    profiles.some((p) => typeof p === "string" && p === "bmaas");
  if (!hasBmaas) {
    errors.push({
      path: "global.osacProfilesList",
      label: "OSAC profiles",
      message: "NetBox inventory requires the bmaas profile",
    });
  }

  return errors;
}

export const NICO_FIELDS = [
  ["osacNicoUrl", "NICo API base URL"],
  ["osacNicoOrg", "Tenant organization"],
  ["osacNicoSiteId", "Site UUID"],
  ["osacNicoTokenUrl", "OAuth token URL"],
  ["osacNicoClientId", "OAuth client ID"],
  ["osacNicoClientSecret", "OAuth client secret"],
] as const;

function hasPoolLabels(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const labels = Object.entries(value);
  return (
    labels.length > 0 &&
    labels.every(([key, v]) => key.length > 0 && typeof v === "string")
  );
}

export function validateOsacNicoFields(
  data: Record<string, unknown>,
  showValidation: boolean,
): FieldValidationError[] {
  if (!showValidation || data.osacNicoEnabled !== true) return [];
  const errors: FieldValidationError[] = [];
  for (const [key, label] of NICO_FIELDS) {
    const path = `global.${key}`;
    const value = data[key];
    if (key === "osacNicoSiteId" && value === undefined) continue;
    if (typeof value !== "string" || !value.trim()) {
      errors.push({ path, label, message: `${label} is required` });
    } else if (key.endsWith("Url") && !isValidHttpsUrl(value)) {
      errors.push({ path, label, message: "Use an HTTPS URL" });
    }
  }
  if (!hasPoolLabels(data.osacNicoMachinePoolSelector)) {
    errors.push({
      path: "global.osacNicoMachinePoolSelector",
      label: "Machine pool labels",
      message: "Enter a JSON object with at least one label and string values",
    });
  }
  if (
    !Array.isArray(data.osacProfilesList) ||
    !data.osacProfilesList.includes("bmaas")
  ) {
    errors.push({
      path: "global.osacProfilesList",
      label: "OSAC profiles",
      message: "NICo requires the bmaas profile",
    });
  }
  const networking = getOsacNetworking(data);
  if (networking.provisioningEnabled !== false || networking.netris) {
    errors.push({
      path: "global.osacNetworking",
      label: "Fabric manager",
      message: "Select None for the fabric manager to use NICo",
    });
  }
  return errors;
}

/** Detect illegally multi-enabled inventory backends (rehydration). */
export function validateOsacExclusiveInventoryBackend(
  globalData: Record<string, unknown>,
): FieldValidationError[] {
  const enabled = [
    globalData.osacBcmEnabled === true,
    globalData.osacMetal3Enabled === true,
    globalData.osacNetboxEnabled === true,
    globalData.osacNicoEnabled === true,
  ].filter(Boolean).length;

  if (enabled <= 1) return [];

  return [
    {
      path: "global.osacBcmEnabled",
      label: "Inventory backend",
      message:
        "Only one inventory backend may be enabled (BCM, Metal3, NetBox, or NICo)",
    },
  ];
}

/** OSAC inventory checks for wizard navigation (Continue). Not gated on UI showValidation. */
export function validateOsacInventoryBackends(
  globalData: Record<string, unknown>,
): FieldValidationError[] {
  return [
    ...validateOsacExclusiveInventoryBackend(globalData),
    ...validateOsacBcmFields(globalData, true),
    ...validateOsacMetal3Fields(globalData, true),
    ...validateOsacNetboxFields(globalData, true),
    ...validateOsacNicoFields(globalData, true),
  ];
}
