export const METAL3_DOC =
  "https://github.com/metal3-io/bare-metal-operator/blob/main/README.md";

export const BARE_METAL_PROVISIONING_INTRO =
  "Connect an external inventory source so bare metal as a service can discover servers and provision them. Only one source can be enabled at a time.";

export type NetboxTokenSource = "secret" | "plaintext";

export const NETBOX_TOKEN_SECRET_HELPER =
  "Create the Kubernetes Secret in the OSAC release namespace before deploy. Empty name/key use chart defaults (osac-netbox-token / token).";

export const NETBOX_TOKEN_PLAINTEXT_HELPER =
  "Saved as plain text on the Landing Zone.";

export type NetboxTokenSourceOption = {
  value: NetboxTokenSource;
  label: string;
  description: string;
};

export const NETBOX_TOKEN_SOURCE_OPTIONS: NetboxTokenSourceOption[] = [
  {
    value: "secret",
    label: "Existing Secret (Recommended)",
    description: NETBOX_TOKEN_SECRET_HELPER,
  },
  {
    value: "plaintext",
    label: "Plaintext token",
    description: NETBOX_TOKEN_PLAINTEXT_HELPER,
  },
];

export function isNetboxTokenSource(value: string): value is NetboxTokenSource {
  return value === "secret" || value === "plaintext";
}

/** Payload keys cleared when leaving NetBox (field-clear contract). */
export const NETBOX_PAYLOAD_FIELDS = [
  "osacNetboxUrl",
  "osacNetboxBmhNamespace",
  "osacNetboxTokenValue",
  "osacNetboxTokenSecret",
  "osacNetboxTokenSecretKey",
  /** Wizard-session only; not in OSAC_PLUGIN_KEYS / schema (stripped on write). */
  "osacNetboxTokenSource",
  "osacNetboxCaCert",
  "osacNetboxCaSecret",
  "osacNetboxAllowInsecureHTTP",
] as const;

export const NICO_PAYLOAD_FIELDS = [
  "osacNicoUrl",
  "osacNicoOrg",
  "osacNicoSiteId",
  "osacNicoTokenUrl",
  "osacNicoClientId",
  "osacNicoClientSecret",
  "osacNicoMachinePoolSelector",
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

/** Enable flags + payload keys cleared when BMaaS is deselected. */
export const BARE_METAL_INVENTORY_FIELDS = [
  "osacBcmEnabled",
  "osacMetal3Enabled",
  "osacNetboxEnabled",
  "osacNicoEnabled",
  ...NICO_PAYLOAD_FIELDS,
  ...BCM_PAYLOAD_FIELDS,
  ...METAL3_PAYLOAD_FIELDS,
  ...NETBOX_PAYLOAD_FIELDS,
] as const;

export type BareMetalProvisioningProvider =
  | "none"
  | "bcm"
  | "metal3"
  | "netbox"
  | "nico";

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
    },
    {
      value: "netbox",
      label: "NetBox",
      description: "NetBox DCIM inventory for bare metal as a service",
    },
    {
      value: "nico",
      label: "NVIDIA NICo",
      description: "Use an existing NICo Machine pool and Flat VPC",
    },
    {
      value: "none",
      label: "None",
      description: "Do not connect an external inventory source in this wizard",
    },
  ];

export function isBareMetalProvisioningProvider(
  value: string,
): value is BareMetalProvisioningProvider {
  return (
    value === "none" ||
    value === "bcm" ||
    value === "metal3" ||
    value === "netbox" ||
    value === "nico"
  );
}

export function getBareMetalProvisioningProvider(
  bcmEnabled: boolean,
  metal3Enabled: boolean,
  netboxEnabled: boolean,
  nicoEnabled: boolean,
): BareMetalProvisioningProvider {
  if (bcmEnabled) return "bcm";
  if (metal3Enabled) return "metal3";
  if (netboxEnabled) return "netbox";
  if (nicoEnabled) return "nico";
  return "none";
}
