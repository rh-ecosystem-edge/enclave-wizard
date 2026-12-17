# Enclave testing

Enclave documents how Enclave is tested. This page only links there.

Repository: [rh-ecosystem-edge/enclave](https://github.com/rh-ecosystem-edge/enclave)

## Enclave docs

| Topic | Doc |
|-------|-----|
| Local lab CI | [`docs/LOCAL_TESTING.md`](https://github.com/rh-ecosystem-edge/enclave/blob/main/docs/LOCAL_TESTING.md) |
| GitHub workflows and slash commands | [`ci/docs/CI_WORKFLOWS.md`](https://github.com/rh-ecosystem-edge/enclave/blob/main/ci/docs/CI_WORKFLOWS.md) |
| Validate targets and triage | [`ci/docs/CI_TROUBLESHOOTING.md`](https://github.com/rh-ecosystem-edge/enclave/blob/main/ci/docs/CI_TROUBLESHOOTING.md) |
| Plugin and schema validation | [`docs/PLUGIN_ARCHITECTURE.md`](https://github.com/rh-ecosystem-edge/enclave/blob/main/docs/PLUGIN_ARCHITECTURE.md) |
| VM infra and isolation | [`ci/docs/vm-infra.md`](https://github.com/rh-ecosystem-edge/enclave/blob/main/ci/docs/vm-infra.md) |
| ODF / Ceph CI | [`ci/docs/ODF_CEPH_CI.md`](https://github.com/rh-ecosystem-edge/enclave/blob/main/ci/docs/ODF_CEPH_CI.md) |
| Make targets | Repo root `README.md`, `Makefile`, `Makefile.ci` |

## Boundary

| Repo | Owns |
|------|------|
| enclave-wizard | Wizard unit/API tests and wizard E2E. See [E2E tests](e2e.md). |
| enclave | Lab validation, cluster E2E, schemas, plugins, and CI workflows. |
