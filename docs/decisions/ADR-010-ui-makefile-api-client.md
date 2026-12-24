# ADR-010: UI Makefile owns OpenAPI client generation

## Status

Superseded in part by [ADR-013](ADR-013-ui-package-json-scripts.md). Its
containerized generator decision remains in force.

## Date

2026-12-18

## Context

The wizard UI consumes a generated TypeScript client
(`@enclave-wizard-ui/api-client`) built from the OpenAPI document that Huma
publishes ([ADR-002](ADR-002-huma-openapi-from-go-types.md),
[ADR-007](ADR-007-ui-client-owned-wizard.md)). Contributors need one clear,
repeatable way to regenerate that package after API or model changes.

`ui/Makefile` previously wrapped several day-to-day UI tasks in Node
containers (`build`, `check`, `test`, `dev-server`) in addition to client
generation. Those container targets duplicated Yarn scripts in
`ui/package.json`, drifted from CI (which runs Yarn on the runner), and made
the Makefile look like a general UI task runner.

The Makefile was streamlined so its only product target is client generation.
This ADR records that regeneration path.

## Decision

1. **`ui/Makefile` is for API client generation** — The public product target
   is `api-client` (`cd ui && make api-client`, or `make -C ui api-client`).
   Use `make -C ui help` for the live target list; do not invent other UI Make
   targets.
2. **Containerized OpenAPI Generator** — Generation runs via Podman or Docker
   with a pinned `openapi-generator-cli` image. Generator settings live in
   `ui/openapitools.json` (input
   `packages/api-client/api/openapi.yaml`, output under
   `packages/api-client`, `typescript-fetch`).
3. **Regeneration workflow** — After Go/OpenAPI changes:
   1. Refresh `ui/packages/api-client/api/openapi.yaml` from a running wizard
      (`GET /openapi.yaml`).
   2. Run `cd ui && make api-client`.
   3. Commit the updated spec and generated sources under
      `ui/packages/api-client/` as required by the change.
4. **Yarn owns day-to-day UI work** — Install, lint, unit test, Vite start, and
   production UI asset builds use Yarn scripts from `ui/` (host Node 24). They
   are not UI Makefile responsibilities.

## Alternatives Considered

### Keep a multi-target containerized `ui/Makefile`

- Pros: One entry point for contributors without host Node
- Cons: Duplicates Yarn; drifts from CI host Yarn; more Make surface to maintain
- Rejected: Streamlined Makefile; Yarn for UI tasks; Make for client generation

### Run `openapi-generator-cli` on the host (npx / global install)

- Pros: No container runtime
- Cons: Version skew across machines; harder to match CI and other developers
- Rejected: Pinned container image + `openapitools.json` keep generation
  reproducible

### Generate the client only in CI and never locally

- Pros: Fewer local tools
- Cons: Slow feedback; harder to review generated diffs with the API change
- Rejected: Local `make api-client` remains the contributor path

### Hand-maintain TypeScript API types

- Pros: No codegen
- Cons: Drift from OpenAPI/Go models
- Rejected earlier in [ADR-007](ADR-007-ui-client-owned-wizard.md); unchanged

## Consequences

- Living docs and agent skills that regenerate the client must point at
  `cd ui && make api-client` (see [How to add an API endpoint](../how-to/add-api-endpoint.md)).
- Changing the generator image, OpenAPI Generator version, or
  `openapitools.json` options is a deliberate tooling change; document it with
  the Make target and commit regenerated output when needed.
- Contributors need Podman or Docker only for client regeneration, not for
  ordinary Yarn-based UI development.
- Reintroducing containerized UI build/check/test Make targets would challenge
  this ADR; prefer Yarn (and CI host Yarn) unless a new decision supersedes it.

## Supersedes

| Older ADR | Clause | Current rule in this ADR |
|-----------|--------|--------------------------|
| [ADR-007](ADR-007-ui-client-owned-wizard.md) | Decision § "API client and app structure" (generator workflow) | Decision §§1–3 |
| [ADR-002](ADR-002-huma-openapi-from-go-types.md) | Consequences (TypeScript client regeneration path) | Decision §3 |
| [ADR-009](ADR-009-remove-nginx-quadlet-path.md) | Context / out of scope (ephemeral Node UI Make targets) | Decision §§1 and 4 |

## Superseded by

| Clause | Superseding ADR |
|--------|-----------------|
| Decision §1 and §3, and Consequences that cite `make api-client` | [ADR-013](ADR-013-ui-package-json-scripts.md) |
