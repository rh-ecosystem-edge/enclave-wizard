export const BCM_PRODUCT_DOC =
  "https://docs.nvidia.com/base-command-manager/base-command-manager-user-guide/latest/overview.html";
export const METAL3_DOC =
  "https://github.com/metal3-io/bare-metal-operator/blob/main/README.md";
export const NETBOX_DOC = "https://netboxlabs.com/docs/netbox/en/stable/";

export const BARE_METAL_PROVISIONING_INTRO =
  "Connect an external inventory source so bare metal as a service can discover servers and provision them. Only one source can be enabled at a time.";

export type NetboxTokenPath = "secret" | "paste";

export const NETBOX_TOKEN_SECRET_HELPER =
  "Create the Kubernetes Secret in the OSAC release namespace before deploy. Empty name/key use chart defaults (osac-netbox-token / token).";

export const NETBOX_TOKEN_PASTE_HELPER =
  "Saved as plain text on the Landing Zone.";

/** Payload keys cleared when leaving NetBox (field-clear contract). */
export const NETBOX_PAYLOAD_FIELDS = [
  "osacNetboxUrl",
  "osacNetboxBmhNamespace",
  "osacNetboxTokenValue",
  "osacNetboxTokenSecret",
  "osacNetboxTokenSecretKey",
  "osacNetboxCaCert",
  "osacNetboxCaSecret",
  "osacNetboxAllowInsecureHTTP",
] as const;

export const BCM_PAYLOAD_FIELDS = [
  "osacBcmUrl",
  "osacBcmCert",
  "osacBcmKey",
  "osacBcmCaCert",
  "osacBcmInsecureSkipVerify",
  "osacBcmHostClass",
  "osacBcmBmhNamespace",
] as const;

export const METAL3_PAYLOAD_FIELDS = [
  "osacMetal3Namespace",
  "osacMetal3HostClass",
] as const;

export type BareMetalProvisioningProvider =
  | "none"
  | "bcm"
  | "metal3"
  | "netbox";

export type BareMetalProvisioningProviderOption = {
  value: BareMetalProvisioningProvider;
  label: string;
  description: string;
  docUrl?: string;
};

export const BARE_METAL_PROVISIONING_PROVIDERS: BareMetalProvisioningProviderOption[] =
  [
    {
      value: "metal3",
      label: "Metal3 (BareMetalHost)",
      description: "Existing BareMetalHost CRs in an OpenShift namespace",
      docUrl: METAL3_DOC,
    },
    {
      value: "bcm",
      label: "NVIDIA Base Command Manager (BCM)",
      description: "BCM head node API with client certificate authentication",
      docUrl: BCM_PRODUCT_DOC,
    },
    {
      value: "netbox",
      label: "NetBox",
      description: "NetBox DCIM inventory for bare metal as a service",
      docUrl: NETBOX_DOC,
    },
    {
      value: "none",
      label: "None",
      description:
        "Do not connect an external inventory source in this wizard",
    },
  ];

export function isBareMetalProvisioningProvider(
  value: string,
): value is BareMetalProvisioningProvider {
  return (
    value === "none" ||
    value === "bcm" ||
    value === "metal3" ||
    value === "netbox"
  );
}

export function getBareMetalProvisioningProvider(
  bcmEnabled: boolean,
  metal3Enabled: boolean,
  netboxEnabled: boolean,
): BareMetalProvisioningProvider {
  if (bcmEnabled) return "bcm";
  if (metal3Enabled) return "metal3";
  if (netboxEnabled) return "netbox";
  return "none";
}
