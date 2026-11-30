# OSAC-8390 — Definition of Done evidence (OSAC-7715)

Schema-valid representative `config/plugins/osac.yaml` bodies for the three
profile selections required by [OSAC-7715](https://redhat.atlassian.net/browse/OSAC-7715).

## Enclave schema pin

| Field | Value |
|-------|--------|
| Enclave path | `/Users/jkilzi/Projects/enclave-home/submodules/enclave` |
| Enclave SHA | `b8e0e5aefe0b03fe7988f0bd1abe88b498e67e8d` (`b8e0e5a`) |
| Schema | `plugins/osac/schemas/config.yaml` |

## Fixtures

| File | `osacProfilesList` | Notes |
|------|--------------------|--------|
| `vmaas-only.yaml` | `[vmaas]` | VMaaS-only |
| `bmaas-only.yaml` | `[bmaas]` | BMaaS-only (no BCM/Metal3) |
| `caas-vmaas.yaml` | `[caas, vmaas]` | Valid CaaS companion (OSAC-5255) |

All fixtures include required `osacAapLicenseFile`. **Networking is omitted**
(optional). Wizard must not write `k8s_only` (rejected by schema enum
`["", "cudn_evpn"]`). Full networking UI parity remains OSAC-7427.

## Validation command

From the wizard worktree root:

```bash
ENCLAVE_DIR=/Users/jkilzi/Projects/enclave-home/submodules/enclave

uvx --from 'jsonschema[format]' --with pyyaml \
  python hack/osac-7715-dod/validate.py --enclave-dir "$ENCLAVE_DIR"
```

The script merges Enclave `schemas/definitions.yaml` into the plugin schema
(same approach as Enclave Ansible `combine(..., recursive=True)`).

Do **not** add these files under Enclave `test-fixtures/` — they are Wizard
DoD evidence only.

## Caveats

- Schema does not encode the chart rule “caas requires vmaas or bmaas”; Wizard
  enforces that at selection time (`flavorConstraints`).
- `osacNetworking` with incomplete managers / `k8s_only` fails schema; omit
  networking or use a complete Netris block when needed.
- These bodies match post–OSAC-7715 Wizard write shape (`osacProfilesList`, no
  `osacProfile`).
