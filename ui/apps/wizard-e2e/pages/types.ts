export interface LandingZoneConfig {
  disconnected: boolean;
  lzBmcIP: string;
  lzBmcHostname?: string;
}

export interface StorageConfig {
  storagePlugin?: string;
  quayUser?: string;
  quayPassword?: string;
  quayBackend?: string;
  rgw?: {
    access_key: string;
    secret_key: string;
    bucket_name: string;
    hostname: string;
  };
  enableOdf?: boolean;
  odfExternalConfig?: string;
}

export interface HostEntry {
  name: string;
  macAddress: string;
  ipAddress: string;
  redfish: string;
  redfishUser: string;
  redfishPassword: string;
  rootDisk: string;
  bmcSystemId?: string;
}

export interface HubClusterConfig {
  baseDomain: string;
  clusterName: string;
  machineNetwork: string;
  apiVIP: string;
  ingressVIP: string;
  rendezvousIP: string;
  defaultDNS: string;
  defaultGateway: string;
  defaultPrefix: number;
  pullSecret: string;
  sshPubKey: string;
  hosts: HostEntry[];
}

export interface OsacNetrisConfig {
  controllerUrl: string;
  username: string;
  password: string;
  siteId: string;
  tenantId: string;
  tenantName: string;
}

export type BareMetalProvisioningProvider =
  | "none"
  | "bcm"
  | "metal3"
  | "netbox"
  | "nico";

export interface OsacNicoConfig {
  url: string;
  org: string;
  siteId?: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  machinePoolSelector: Record<string, string>;
}

export interface OsacNetboxConfig {
  url: string;
  bmhNamespace: string;
  tokenValue?: string;
  tokenSecret?: string;
  tokenSecretKey?: string;
  caCert?: string;
  caSecret?: string;
  allowInsecureHTTP?: boolean;
}

export interface OsacConfig {
  aapLicenseFilePath?: string;
  aapLicenseFilename?: string;
  byoDatabase?: boolean;
  databaseUrl?: string;
  rhbkInstances?: number;
  rhbkDeployDatabase?: boolean;
  rhbkDbSize?: string;
  netris?: OsacNetrisConfig;
  inventoryBackend?: BareMetalProvisioningProvider;
  netbox?: OsacNetboxConfig;
  nico?: OsacNicoConfig;
}

export interface CaasConfig {
  dnsClass?: string;
  dnsZone: string;
}
