import { useCallback } from "react";
import {
  getOsacNetworking,
  isNetrisFabricManager,
  nicoNetworking,
  type OsacNetworkingData,
} from "../../osacNetworkingValidation.ts";
import { useOsacGlobal } from "./useOsacGlobal.ts";

export type OsacFabricManager = "none" | "netris";

export type OsacFabricManagerOption = {
  value: OsacFabricManager;
  label: string;
  description: string;
};

export const NETWORKING_INTRO =
  "Choose the platform fabric manager. None (empty Kubernetes manager) is the default; select Netris to connect a fabric controller.";

export const OSAC_FABRIC_MANAGERS: OsacFabricManagerOption[] = [
  {
    value: "netris",
    label: "Netris",
    description:
      "Configure Netris as the fabric manager for cluster and network fulfillment.",
  },
  {
    value: "none",
    label: "None",
    description:
      "No fabric manager — leave the Kubernetes manager unset (empty k8sManager).",
  },
];

export function isOsacFabricManager(value: string): value is OsacFabricManager {
  return value === "none" || value === "netris";
}

export function getOsacFabricManager(
  netrisSelected: boolean,
): OsacFabricManager {
  return netrisSelected ? "netris" : "none";
}

/** Shared osacNetworking read/write for networking section components. */
export function useOsacNetworking() {
  const { globalData, setField, showValidation } = useOsacGlobal();

  const networking = getOsacNetworking(globalData);
  const netrisSelected = isNetrisFabricManager(networking);
  const netris = networking.netris ?? {};
  const netrisCredentials = netris.credentials ?? {};
  const netrisControllerUrl = netris.controllerUrl ?? "";
  const netrisUsername = netrisCredentials.username ?? "";
  const netrisPassword = netrisCredentials.password ?? "";
  const netrisSiteId = netris.siteId ?? "";
  const netrisTenantId = netris.tenantId ?? "";
  const netrisTenantName = netris.tenantName ?? "";

  const setNetworking = useCallback(
    (next: OsacNetworkingData) => setField("osacNetworking", next),
    [setField],
  );

  const setFabricManager = useCallback(
    (mode: OsacFabricManager) => {
      if (mode === "none") {
        setNetworking(
          globalData.osacNicoEnabled === true
            ? nicoNetworking(globalData)
            : { fabricManager: "", k8sManager: "" },
        );
        return;
      }
      setNetworking({
        fabricManager: "netris",
        k8sManager: "",
        netris: {
          controllerUrl: netrisControllerUrl,
          credentials: {
            username: netrisUsername,
            password: netrisPassword,
          },
          siteId: netrisSiteId,
          tenantId: netrisTenantId,
          tenantName: netrisTenantName,
        },
      });
    },
    [
      globalData,
      setNetworking,
      netrisControllerUrl,
      netrisUsername,
      netrisPassword,
      netrisSiteId,
      netrisTenantId,
      netrisTenantName,
    ],
  );

  const patchNetris = useCallback(
    (patch: NonNullable<OsacNetworkingData["netris"]>) => {
      setNetworking({
        fabricManager: "netris",
        k8sManager: "",
        netris: {
          controllerUrl: netrisControllerUrl,
          siteId: netrisSiteId,
          tenantId: netrisTenantId,
          tenantName: netrisTenantName,
          ...patch,
          credentials: {
            username: netrisUsername,
            password: netrisPassword,
            ...patch.credentials,
          },
        },
      });
    },
    [
      setNetworking,
      netrisControllerUrl,
      netrisUsername,
      netrisPassword,
      netrisSiteId,
      netrisTenantId,
      netrisTenantName,
    ],
  );

  return {
    globalData,
    networking,
    netrisSelected,
    netrisControllerUrl,
    netrisUsername,
    netrisPassword,
    netrisSiteId,
    netrisTenantId,
    netrisTenantName,
    setNetworking,
    setFabricManager,
    patchNetris,
    showValidation,
  };
}
