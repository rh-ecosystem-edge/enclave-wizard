# OSAC Configuration Reference

## Experiences

OSAC defines three service experiences. The Wizard FALLBACK composition (used when
`GET /api/v1/experiences` is unavailable) enables these plugins for each:

| Experience | Profile ID | Plugins | Description |
|---|---|---|---|
| **CaaS** | `caas` | trust-manager, rhbk, aap, amq-streams, osac | Self-service OpenShift cluster provisioning with Hosted Control Planes on bare metal |
| **VMaaS** | `vmaas` | trust-manager, rhbk, aap, cnv, amq-streams, osac | Self-service virtual machine provisioning on OpenShift Virtualization |
| **BMaaS** | `bmaas` | trust-manager, rhbk, aap, amq-streams, osac | Self-service bare metal server provisioning and lifecycle management |

Selecting multiple experiences results in the union of their plugins.

**Not in FALLBACK:** `authorino` is not part of these experiences. VMaaS includes
`cnv` (OpenShift Virtualization) before `osac`, matching Enclave
`experiences/vmaas/experience.yaml`. Live Enclave experience YAML from
`GET /api/v1/experiences` can still differ from FALLBACK for other add-ons.

A separate **GPU Compute** (`gpu`) experience maps to the `nvidia-gpu` plugin only.

### Flavor selection rules (OSAC-5255)

- At least one of `caas`, `vmaas`, or `bmaas` is required.
- **CaaS requires VMaaS and/or BMaaS** as a companion. CaaS alone is invalid.
- VMaaS-only and BMaaS-only are valid.

## OSAC Profiles List

The Enclave `osac` plugin schema uses **`osacProfilesList`** (array of
`vmaas` | `caas` | `bmaas`), not a single `osacProfile` enum. There is no
`development` profile: select every needed profile in the list.

| Profile in list | Typical controllers enabled | Use case |
|---|---|---|
| `caas` | `clusterOrder`, `tenant`, `networking` | Cluster provisioning |
| `vmaas` | `computeInstance`, `tenant`, `networking` | VM provisioning |
| `bmaas` | `tenant`, `networking` | Bare metal provisioning |

When multiple profiles are listed, the chart enables the union of their
controllers. Example: `["caas", "vmaas"]` covers CaaS + VMaaS without a
`development` shorthand.

## Plugin Configuration

### OSAC Plugin (`config/plugins/osac.yaml`)

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `osacAapLicenseFile` | string | **Yes** | — | Path to AAP license manifest.zip on the landing zone |
| `osacProfilesList` | array of enum | No* | — | Enabled profiles: `vmaas`, `caas`, `bmaas` (min 1 item when set; unique) |
| `osacBYODatabase` | bool | No | `false` | Use external PostgreSQL instead of built-in dev postgres |
| `osacDatabaseUrl` | string | No | — | PostgreSQL connection URL (used when `osacBYODatabase=true`) |
| `osacNetworking` | object | No | — | Networking profile passed through to Helm `global.networking` (see below) |
| `osacBcmEnabled` | bool | No | — | Enable NVIDIA BCM inventory (mutually exclusive with other inventory sources) |
| `osacMetal3Enabled` | bool | No | — | Enable Metal3 BareMetalHost inventory (mutually exclusive) |
| `osacNetboxEnabled` | bool | No | — | Enable NetBox BMaaS inventory (mutually exclusive with other inventory sources) |
| `osacNicoEnabled` | bool | No | false | Use an existing NICo deployment for BMaaS |
| `osacNicoUrl` | string | with NICo | — | HTTPS API base URL |
| `osacNicoOrg` | string | with NICo | — | Tenant organization |
| `osacNicoSiteId` | string | No | — | Restrict selection to a site UUID |
| `osacNicoTokenUrl` | string | with NICo | — | HTTPS OAuth token endpoint |
| `osacNicoClientId` | string | with NICo | — | Worker client ID |
| `osacNicoClientSecret` | string | with NICo | — | Worker client secret, masked in Review |
| `osacNicoMachinePoolSelector` | map | with NICo | — | Machine labels with string values |
| `osacNetboxUrl` | string | when NetBox on | — | NetBox API base URL; must match case-insensitive `^https://` unless `osacNetboxAllowInsecureHTTP` (then `http://` and `https://` are OK) |
| `osacNetboxBmhNamespace` | string | when NetBox on | — | Namespace for BareMetalHosts / BMC credential Secrets |
| `osacNetboxTokenValue` | string | No | — | Plaintext API token (XOR with Secret path; Wizard Review redacts as `***`) |
| `osacNetboxTokenSecret` | string | No | chart default `osac-netbox-token` | Existing Secret name (operator-created; XOR with paste path) |
| `osacNetboxTokenSecretKey` | string | No | chart default `token` | Key inside the token Secret (`^[A-Za-z0-9._-]+$`) |
| `osacNetboxCaCert` | string | No | — | Optional PEM CA for the NetBox endpoint (wins over CA Secret when both are set) |
| `osacNetboxCaSecret` | string | No | chart default `osac-netbox-ca` | Optional Secret name holding the NetBox CA |
| `osacNetboxAllowInsecureHTTP` | bool | No | `false` | Passthrough to `bmf.netbox.allowInsecureHTTP` (URL scheme policy is chart / installer owned) |

\* Schema requires `osacAapLicenseFile` only. The Wizard always writes
`osacProfilesList` from the selected flavors. BCM / Metal3 / NetBox / NICo inventory
backends require `bmaas` in the list (Enclave schema constraint). At most one
of these inventory providers can be enabled.

#### NICo inventory

Use an Enclave plugin and OSAC chart with support for `bmf.nico`.
Select **BMaaS**, **None** for the fabric manager and **NVIDIA NICo** for
bare-metal provisioning. Enter labels as a JSON object such as `{"pool":"east"}`.
NICo uses an existing Flat VPC. The Wizard writes
`osacNetworking.provisioningEnabled: false`. The registered name `netris`
does not activate network provisioning or require Netris credentials.

Review masks the client secret. Protect `plugins/osac.yaml` on the Landing Zone
because it contains the value needed for deployment.

#### NetBox inventory

NetBox is **external**: provision it outside Enclave. The Wizard only collects
connection details (same model as BCM). Enclave does not deploy NetBox or
auto-generate API tokens.

#### NetBox token paths (XOR)

When `osacNetboxEnabled: true`, choose **one** token path in the Wizard:

| Path | Wizard fields | Deploy behavior |
|---|---|---|
| **Existing Secret** (default) | Secret name/key set, or omitted → chart defaults; no `osacNetboxTokenValue` | Use the operator-created Secret (`osac-netbox-token` / `token` by default) |
| **Paste token** | `osacNetboxTokenValue` set; Secret name/key cleared | Chart create-on-missing uses the plaintext value |

The Wizard enforces XOR: plaintext token and Secret name/key must not both be
set. If the named Secret is missing and `osacNetboxTokenValue` is empty, Helm
render fails (create the Secret first, or paste a token).

There is **no** `osacNetboxHostClass` field (upstream hardcodes `metal3`).

### Networking (`osacNetworking`)

Mirrors the osac-installer network manager contract (`fabricManager` /
`k8sManager`). Fixed at installation.

| Path | `fabricManager` | `k8sManager` | Notes |
|---|---|---|---|
| **None (no fabric)** | `""` | `""` | Wizard default. Does **not** seed `k8s_only` (removed from the Enclave schema). |
| **Netris** | `netris` | `""` or `cudn_evpn` | Requires `netris` connection settings when provisioning is enabled. Allowed `k8sManager` values are only `""` and `cudn_evpn`. |

```yaml
# No-fabric path (Wizard "None")
osacNetworking:
  fabricManager: ""
  k8sManager: ""
```

```yaml
# Netris fabric (example)
osacNetworking:
  fabricManager: netris
  k8sManager: ""   # or cudn_evpn when VMaaS needs the chart default
  netris:
    controllerUrl: "https://netris.example.com"
    credentials:
      username: netris
      password: secret
    siteId: "1"
    tenantId: "1"
    tenantName: Admin
```

### RHBK Plugin (`config/plugins/rhbk.yaml`)

| Field | Type | Default | Description |
|---|---|---|---|
| `rhbk_instances` | int | `1` | Number of Keycloak replicas |
| `rhbk_deploy_database` | bool | `true` | Deploy PostgreSQL alongside Keycloak |
| `rhbk_db_size` | string | `5Gi` | PVC size for Keycloak's PostgreSQL |

### Trust Manager Plugin (defaults only)

| Field | Default | Description |
|---|---|---|
| `trust_manager_cluster_issuer` | `default-ca` | ClusterIssuer name |
| `trust_manager_ca_issuer_duration` | `87600h` | CA certificate lifetime (10 years) |
| `trust_manager_ca_issuer_renew_before` | `8760h` | Renew window (1 year before expiry) |
| `trust_manager_ca_bundle_name` | `ca-bundle` | ConfigMap name for CA bundle |

### AAP Plugin (no configuration required)

Installs the AAP operator only. The OSAC plugin's Helm chart manages the AAP instance.

### AMQ Streams Plugin

Part of the FALLBACK CaaS / VMaaS / BMaaS composition (`amq-streams`, order 104).
See the Enclave plugin defaults for configuration details.

## OSAC Helm Chart Values

The OSAC Helm chart (from `osac-installer`) exposes these key configuration areas:

### Operator

```yaml
operator:
  controllers:
    clusterOrder: true      # Driven by profiles in osacProfilesList
    computeInstance: true   # Driven by profiles in osacProfilesList
    tenant: true            # Always enabled
    networking: true        # Always enabled
  aap:
    url: ""                 # Set post-install automatically
    insecureSkipVerify: "true"
    statusPollInterval: "30s"
    templatePrefix: "osac"
```

### Fulfillment Service

```yaml
service:
  variant: openshift
  auth:
    issuerUrl: "https://<keycloak>/realms/osac"    # Auto-derived from RHBK
  database:
    connection:                                     # Auto-configured from osac plugin
      - secret: { name: fulfillment-db }
  certs:
    issuerRef: { kind: ClusterIssuer, name: default-ca }
    caBundle: { configMap: ca-bundle }
```

### AAP Instance

```yaml
aap:
  aap:
    instance:
      enabled: true
      name: "osac-aap"
      controller: { disabled: false }
      eda: { disabled: false }
      hub: { disabled: true }
      lightspeed: { disabled: true }
  bootstrap:
    enabled: true
    backoffLimit: 15
```

### Bare Metal Fulfillment (BMaaS)

```yaml
bmf:
  image:
    repository: ghcr.io/osac-project/bare-metal-fulfillment-operator
    tag: latest
  secrets:
    inventoryConfig: "osac-inventory-config"
    managementConfig: "osac-management-config"
    osClouds: "osac-os-clouds"
  configMaps:
    profiles: "osac-profiles"
```

### Cluster Fulfillment (CaaS)

```yaml
clusterFulfillment:
  enabled: false        # Enable for CaaS with external network integration
  config:
    NETWORK_CLASS: ""
    NETWORK_STEPS_COLLECTION: ""
    EXTERNAL_ACCESS_BASE_DOMAIN: ""
    HOSTED_CLUSTER_BASE_DOMAIN: ""
    HOSTED_CLUSTER_CONTROLLER_AVAILABILITY_POLICY: ""
    HOSTED_CLUSTER_INFRASTRUCTURE_AVAILABILITY_POLICY: ""
  secret:
    AWS_ACCESS_KEY_ID: ""
    AWS_SECRET_ACCESS_KEY: ""
```

### Database

```yaml
# Built-in dev postgres (default)
bundledPostgres:
  enabled: false        # Enclave manages its own PostgreSQL deployment

# BYO database
# osacBYODatabase: true
# osacDatabaseUrl: "postgres://user@host:5432/dbname?sslmode=require"
```

## Configuration Combinations

### CaaS with companion (VMaaS)

CaaS alone is invalid. Pair it with VMaaS and/or BMaaS:

```yaml
# config/plugins/osac.yaml
osacAapLicenseFile: /path/to/manifest.zip
osacProfilesList:
  - caas
  - vmaas
```

Deploys FALLBACK plugins: trust-manager → rhbk → aap → amq-streams → osac.

### Minimal VMaaS

```yaml
# config/plugins/osac.yaml
osacAapLicenseFile: /path/to/manifest.zip
osacProfilesList:
  - vmaas
```

### Minimal BMaaS

```yaml
# config/plugins/osac.yaml
osacAapLicenseFile: /path/to/manifest.zip
osacProfilesList:
  - bmaas
```

Deploys bare metal fulfillment for hardware lifecycle management. Optional BCM,
Metal3, NetBox, or NICo inventory backends require `bmaas` in `osacProfilesList`
(exactly one backend enabled).

Example with NetBox (paste-token path — Landing Zone file is sensitive):

```yaml
# config/plugins/osac.yaml
osacAapLicenseFile: /path/to/manifest.zip
osacProfilesList:
  - bmaas
osacNetboxEnabled: true
osacNetboxUrl: https://netbox.example.com
osacNetboxBmhNamespace: openshift-machine-api
osacNetboxTokenValue: "<token>"
# Existing-Secret alternative (omit tokenValue):
# osacNetboxTokenSecret: osac-netbox-token
# osacNetboxTokenSecretKey: token
# Optional advanced:
# osacNetboxCaCert: |
#   -----BEGIN CERTIFICATE-----
#   ...
# osacNetboxCaSecret: osac-netbox-ca
# osacNetboxAllowInsecureHTTP: false
```

### Full stack (CaaS + VMaaS + BMaaS)

```yaml
# config/plugins/osac.yaml
osacAapLicenseFile: /path/to/manifest.zip
osacProfilesList:
  - caas
  - vmaas
  - bmaas
```

There is no `development` profile; list every needed profile explicitly.

### Production with External Database

```yaml
# config/plugins/osac.yaml
osacAapLicenseFile: /path/to/manifest.zip
osacProfilesList:
  - caas
  - vmaas
osacBYODatabase: true
osacDatabaseUrl: "postgres://service:password@db.example.com:5432/fulfillment?sslmode=require"
```

### Production with External Keycloak

```yaml
# config/plugins/rhbk.yaml
rhbk_instances: 3
rhbk_deploy_database: false    # Use external PostgreSQL for Keycloak
```

## Deployment Order

Following Enclave's plugin deployment model, FALLBACK plugins deploy in order:

1. `trust-manager` (order 100) — cert-manager ClusterIssuer + CA bundle
2. `rhbk` (order 101) — Red Hat Build of Keycloak
3. `aap` (order 103) — AAP operator (CRDs only)
4. `amq-streams` (order 104) — AMQ Streams
5. `osac` (order 200) — OSAC Helm chart + AAP instance + fulfillment service

Each plugin is deployed via `make deploy-plugin PLUGIN=<name>` from the Enclave
directory. The Wizard automates this by chaining `deploy-plugin.yaml` playbook
runs after the main deployment completes.
