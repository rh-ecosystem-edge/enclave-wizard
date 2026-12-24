# ADR-012: Isolated toolchains for contributors who avoid host Node/Go

## Status

Accepted

## Date

2026-12-18

## Context

Contributing needs a pinned toolchain: Go (from `go.mod`), Node 24 for Yarn
UI work, golangci-lint at the CI pin, and the other tools in
[CONTRIBUTING.md](../../CONTRIBUTING.md). Some contributors do not want those
runtimes on the host.

The project already rejected wrapping day-to-day UI tasks in ephemeral Node
containers inside `ui/Makefile`
([ADR-010](ADR-010-ui-makefile-api-client.md)). PR CI runs host commands on
GitHub runners ([ADR-001](ADR-001-github-actions-ci.md)). Maintainers need a
clear local-work policy when the host stays free of Node and Go, without a
second Make/CI path that duplicates Yarn and Go.

## Decision

1. **Host install remains valid** — Install Go, Node, and the other
   [CONTRIBUTING.md](../../CONTRIBUTING.md) prerequisites on the host and run
   the documented commands there.
2. **Isolated environments are the recommended alternative** — Contributors who
   do not want Node or Go on the host should use a **distrobox** or a
   **devcontainer** (or an equivalent personal container/VM) with the toolchain.
3. **Pins follow project docs** — Inside that environment, use the same versions
   as CONTRIBUTING (`go.mod`, UI `engines`, golangci-lint pin, ansible notes).
   Do not invent a parallel version matrix for containers.
4. **Contributors own the isolation layer** — The project documents pins and
   commands. Contributors provision distrobox, a devcontainer, or another box.
   Maintainers are not required to debug arbitrary host OS package mixes when
   an isolated environment with those pins is available.
5. **Make and CI stay as decided** — Yarn for day-to-day UI
   ([ADR-010](ADR-010-ui-makefile-api-client.md)); host runner commands in PR CI
   ([ADR-001](ADR-001-github-actions-ci.md)). Podman/Docker stay limited to
   existing uses (for example OpenAPI client generation and packaging).

## Alternatives Considered

### Expand Make to a fully containerized workflow for every task

- Pros: One Make entry for contributors with no host Node/Go
- Cons: Duplicates Yarn and Go; drifts from CI; higher maintenance
- Rejected: Same direction as [ADR-010](ADR-010-ui-makefile-api-client.md)

### Require every contributor to install Node and Go on the host

- Pros: Simplest docs; matches CI
- Cons: Blocks people who keep host machines minimal or shared
- Rejected: Distrobox / devcontainer give the same pins without a host install

### Ship one official project image as the only supported path

- Pros: Identical environments for everyone
- Cons: Image lifecycle cost on maintainers; removes host-vs-box choice
- Rejected for now: Recommend isolation and document pins; an official image
  may come later without changing this policy

### Support every host distro and package manager combination

- Pros: No container runtime needed
- Cons: High support load; version skew; weak match to CI pins
- Rejected: CONTRIBUTING pins plus optional isolation reduce that burden

## Consequences

- Contributors who avoid host Node/Go use distrobox or a devcontainer with the
  documented pins, then the same commands as in CONTRIBUTING.
- Maintainers can point at this ADR instead of per-OS install guides or
  restoring containerized UI Make wrappers for ordinary development.
- A first-party `.devcontainer` or published contributor image would implement
  this further; it does not change that isolation is contributor-owned and pins
  stay project-documented.
