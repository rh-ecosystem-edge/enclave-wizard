# ADR-013: UI script orchestration via package.json (no UI Makefile)

## Status

Accepted

## Date

2026-12-20

## Context

The wizard UI is a Node.js workspace. Yarn scripts in `ui/package.json`
already run install, lint, test, Vite, and production builds.

[ADR-010](ADR-010-ui-makefile-api-client.md) placed OpenAPI TypeScript client
generation in `ui/Makefile`. That Makefile was a script orchestration layer.
In a Node.js project, Make duplicates script execution that `package.json`
already provides.

Contributors still need one repeatable way to regenerate
`@enclave-wizard-ui/api-client` from the OpenAPI document that Huma publishes
([ADR-002](ADR-002-huma-openapi-from-go-types.md),
[ADR-007](ADR-007-ui-client-owned-wizard.md)).

## Decision

1. **UI script entry points live in `package.json`** — The UI tree does not
   include a Makefile. Make is not the script runner for UI work.
2. **Client generation entry point** — Run `cd ui && yarn generate:client`.
   That command runs `ui/scripts/generate-client.sh`.
3. **Containerized OpenAPI Generator** — Generation runs via Podman or Docker
   with a pinned `openapi-generator-cli` image. Generator settings live in
   `ui/openapitools.json` (input
   `packages/api-client/api/openapi.yaml`, output under
   `packages/api-client`, `typescript-fetch`). This keeps the generator
   approach in [ADR-010](ADR-010-ui-makefile-api-client.md) Decision §2.
4. **Yarn owns day-to-day UI work** — Install, lint, unit test, Vite start, and
   production UI asset builds use Yarn scripts from `ui/` (host Node 24).

Regeneration workflow after Go/OpenAPI changes:

1. Refresh `ui/packages/api-client/api/openapi.yaml` from a running wizard
   (`GET /openapi.yaml`).
2. Run `cd ui && yarn generate:client`.
3. Commit the updated spec and generated sources under
   `ui/packages/api-client/` as required by the change.

## Alternatives Considered

### Move all `package.json` scripts into Makefiles

- Pros: One Make entry across the repo
- Cons: Duplicates Node package-manager script orchestration. Loses native
  script execution features of Yarn and npm.
- Rejected

## Consequences

- Living docs and agent skills that regenerate the client point at
  `cd ui && yarn generate:client` (see
  [How to add an API endpoint](../how-to/add-api-endpoint.md)).
- Root Make remains the orchestrator for non-UI work.
- Podman or Docker is required for client regeneration. Ordinary Yarn UI
  development uses host Node 24.
- Changing the generator image, OpenAPI Generator version, or
  `openapitools.json` options is a deliberate tooling change. Document it with
  the Yarn script and commit regenerated output when needed.

## Supersedes

| Older ADR | Clause | Current rule in this ADR |
|-----------|--------|--------------------------|
| [ADR-010](ADR-010-ui-makefile-api-client.md) | Decision §1 (Makefile as client-generation owner) | Decision §§1–2 |
| [ADR-010](ADR-010-ui-makefile-api-client.md) | Decision §3 command and Consequences that cite `make api-client` | Regeneration workflow above |

Containerized generation
([ADR-010](ADR-010-ui-makefile-api-client.md) Decision §2) and Yarn for
day-to-day UI work stay in force. The entry point and the rule that the UI
tree has no Makefile live in this ADR.
