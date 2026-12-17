# Architecture Decision Records (ADRs)

As-built decisions for Enclave Wizard. Use these when proposing a refactor:
name the ADR you challenge, and show that the new design still solves the
problem in Context.

| ADR | Title |
|-----|--------|
| [ADR-001](ADR-001-github-actions-ci.md) | GitHub Actions CI for PRs and releases |
| [ADR-002](ADR-002-huma-openapi-from-go-types.md) | Huma on the Go stdlib router; OpenAPI from Go types |
| [ADR-003](ADR-003-wizard-fronts-enclave-tree.md) | Wizard fronts an Enclave directory tree |
| [ADR-004](ADR-004-config-yaml-on-disk.md) | Config persistence is YAML on disk |
| [ADR-005](ADR-005-ansible-runner-tasks.md) | Deploy and validate via ansible-runner tasks |
| [ADR-006](ADR-006-auth-and-tls.md) | Local admin auth and HTTPS transport |
| [ADR-007](ADR-007-ui-client-owned-wizard.md) | Client-owned wizard UI over a thin API |
| [ADR-008](ADR-008-packaging-and-delivery.md) | Packaging and delivery on the Landing Zone |
| [ADR-009](ADR-009-remove-nginx-quadlet-path.md) | Remove the nginx / Podman quadlet UI path |
| [ADR-010](ADR-010-ui-makefile-api-client.md) | UI Makefile owns OpenAPI client generation |
| [ADR-011](ADR-011-vite-dev-optional-https.md) | Vite dev server optional HTTPS from local certs |
| [ADR-012](ADR-012-contributor-isolated-toolchains.md) | Isolated toolchains for contributors who avoid host Node/Go |

Status for ADR-002 through ADR-008: **Accepted** (documented from current
practice on 2026-11-25). ADR-009: **Accepted** (2026-12-16); supersedes
ADR-008 §4. ADR-010 through ADR-012: **Accepted** (2026-12-18). Demo/replay and
e2e strategy ADRs are intentionally out of this baseline.
