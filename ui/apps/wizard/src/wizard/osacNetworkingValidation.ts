import type { FieldValidationError } from "./osacBcmValidation.ts";

export type OsacNetworkingData = {
  provisioningEnabled?: boolean;
  fabricManager?: string;
  k8sManager?: string;
  netris?: {
    controllerUrl?: string;
    credentials?: {
      username?: string;
      password?: string;
    };
    siteId?: string;
    tenantId?: string;
    tenantName?: string;
  };
};

/** No-fabric path: empty k8sManager (k8s_only was removed from the Enclave schema). */
export const DEFAULT_OSAC_NETWORKING: OsacNetworkingData = {
  fabricManager: "",
  k8sManager: "",
};

export function getOsacNetworking(
  globalData: Record<string, unknown>,
): OsacNetworkingData {
  const raw = globalData.osacNetworking;
  if (!raw || typeof raw !== "object") return {};
  return raw as OsacNetworkingData;
}

export function isOsacNetworkingUnset(
  globalData: Record<string, unknown>,
): boolean {
  const raw = globalData.osacNetworking;
  if (!raw || typeof raw !== "object") return true;
  const n = raw as OsacNetworkingData;
  return (
    n.provisioningEnabled === undefined &&
    n.fabricManager === undefined &&
    n.k8sManager === undefined &&
    n.netris === undefined
  );
}

/**
 * Seed empty managers when unset, or strip legacy `k8s_only` (removed from the
 * Enclave schema). Returns null when no change is required.
 */
export function normalizeOsacNetworkingIfNeeded(
  globalData: Record<string, unknown>,
): OsacNetworkingData | null {
  if (isOsacNetworkingUnset(globalData)) {
    return DEFAULT_OSAC_NETWORKING;
  }
  const n = getOsacNetworking(globalData);
  if (n.k8sManager !== "k8s_only") {
    return null;
  }
  return {
    ...n,
    fabricManager: n.fabricManager === "netris" ? "netris" : "",
    k8sManager: "",
  };
}

export function nicoNetworking(
  globalData: Record<string, unknown>,
): OsacNetworkingData {
  const profiles = globalData.osacProfilesList;
  return {
    provisioningEnabled: false,
    fabricManager: "netris",
    k8sManager:
      Array.isArray(profiles) && profiles.includes("vmaas") ? "cudn_evpn" : "",
  };
}

export function usesNicoDefaults(data: Record<string, unknown>): boolean {
  const networking = getOsacNetworking(data);
  return (
    data.osacNicoEnabled === true &&
    networking.provisioningEnabled === false &&
    networking.fabricManager === "netris" &&
    !networking.netris &&
    (!networking.k8sManager || networking.k8sManager === "cudn_evpn")
  );
}

export function isNetrisFabricManager(networking: OsacNetworkingData): boolean {
  return (
    networking.fabricManager === "netris" &&
    networking.provisioningEnabled !== false
  );
}

export function isValidHttpsUrl(url: string): boolean {
  return /^https:\/\/[^/\s:]+(:[0-9]+)?(\/[^\s]*)?$/.test(url.trim());
}

export function validateOsacNetworkingFields(
  globalData: Record<string, unknown>,
  showValidation: boolean,
): FieldValidationError[] {
  if (!showValidation) return [];

  const networking = getOsacNetworking(globalData);
  if (!isNetrisFabricManager(networking)) return [];

  const errors: FieldValidationError[] = [];
  const netris = networking.netris ?? {};
  const credentials = netris.credentials ?? {};

  const requireStr = (
    value: string | undefined,
    path: string,
    label: string,
    message: string,
  ) => {
    if (typeof value !== "string" || !value.trim()) {
      errors.push({ path, label, message });
    }
  };

  const url = netris.controllerUrl ?? "";
  if (!url.trim()) {
    errors.push({
      path: "global.osacNetworking.netris.controllerUrl",
      label: "Netris controller URL",
      message: "Netris controller URL is required (https://…)",
    });
  } else if (!isValidHttpsUrl(url)) {
    errors.push({
      path: "global.osacNetworking.netris.controllerUrl",
      label: "Netris controller URL",
      message: "Netris controller URL must be a valid https:// URL",
    });
  }

  requireStr(
    credentials.username,
    "global.osacNetworking.netris.credentials.username",
    "Netris username",
    "Netris username is required",
  );
  requireStr(
    credentials.password,
    "global.osacNetworking.netris.credentials.password",
    "Netris password",
    "Netris password is required",
  );
  requireStr(
    netris.siteId,
    "global.osacNetworking.netris.siteId",
    "Netris site ID",
    "Netris site ID is required",
  );
  requireStr(
    netris.tenantId,
    "global.osacNetworking.netris.tenantId",
    "Netris tenant ID",
    "Netris tenant ID is required",
  );
  requireStr(
    netris.tenantName,
    "global.osacNetworking.netris.tenantName",
    "Netris tenant name",
    "Netris tenant name is required",
  );

  return errors;
}

/** OSAC networking checks for wizard navigation (Continue). Not gated on UI showValidation. */
export function validateOsacNetworking(
  globalData: Record<string, unknown>,
): FieldValidationError[] {
  return validateOsacNetworkingFields(globalData, true);
}
