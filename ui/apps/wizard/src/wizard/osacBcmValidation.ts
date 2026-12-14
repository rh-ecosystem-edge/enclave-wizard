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

/** Detect illegally multi-enabled inventory backends (rehydration). */
export function validateOsacExclusiveInventoryBackend(
  globalData: Record<string, unknown>,
): FieldValidationError[] {
  const enabled = [
    globalData.osacBcmEnabled === true,
    globalData.osacMetal3Enabled === true,
    globalData.osacNetboxEnabled === true,
  ].filter(Boolean).length;

  if (enabled <= 1) return [];

  return [
    {
      path: "global.osacBcmEnabled",
      label: "Inventory backend",
      message:
        "Only one inventory backend may be enabled (BCM, Metal3, or NetBox)",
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
  ];
}
