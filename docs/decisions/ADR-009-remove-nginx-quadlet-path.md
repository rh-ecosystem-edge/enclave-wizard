# ADR-009: Remove the nginx / Podman quadlet UI path

## Status

Accepted

## Date

2026-12-16

## Context

[ADR-008](ADR-008-packaging-and-delivery.md) made the RPM + embedded UI
(`//go:embed` of `ui/apps/wizard/dist`) the supported Landing Zone delivery
model. It still allowed an **alternate** layout: `hack/provision.sh` installs
nginx config and an `enclave-wizard-ui` Podman quadlet that proxies to a
separate API unit.

That alternate path is now harmful to keep:

1. **Not what deploy uses** — `make deploy` / `hack/deploy-wizard.sh` and the RPM
   (`hack/rpm/enclave-wizard.spec`, `hack/systemd/enclave-wizard.service`)
   install one `enclave-wizard` systemd unit. They do not call
   `hack/provision.sh`.
2. **Already incomplete in-tree** — `hack/provision.sh` copies staged files from
   `/tmp/quadlets/` and `/tmp/nginx-deploy.conf`. Those unit/container/nginx
   sources are not in this repository. The script cannot succeed without
   out-of-band staging that nothing in-tree documents or automates.
3. **Docs and mental model drift** — Guides and diagrams kept describing
   `enclave-wizard-api` + `enclave-wizard-ui` long after the product shipped a
   single binary. Contributors and operators get two architectures for one
   product.
4. **Dual maintenance cost** — TLS termination, ports, proxy rules, and service
   lifecycle would need to stay correct in both the Go binary and an
   nginx/quadlet layout that is not covered by e2e (`make e2e` deploys the
   RPM path).

Local UI development (`make dev-ui`, host Yarn, or `node:24-alpine` build/test
containers) is unrelated to production nginx/quadlet delivery.

## Decision

1. **Delete the alternate production layout** — Remove `hack/provision.sh` and
   living-doc references to `enclave-wizard-ui` / deploy-time nginx as an
   install path.
2. **One delivery architecture** — Production and e2e installs are only:
   RPM → `enclave-wizard.service` → single binary (API + embedded UI + TLS).
3. **Supersede ADR-008 §4** — Withdraw the alternate nginx/quadlet clause in
   [ADR-008](ADR-008-packaging-and-delivery.md). Leave ADR-008 text unchanged
   as history; this ADR is the current rule for that clause.
4. **Docs follow the code** — Living guides must not describe nginx/quadlet as
   current delivery. Historical notes may point here.

### Explicitly out of scope

- Changing the embedded-UI RPM model itself (already decided in ADR-008).
- Removing ephemeral Node containers used for `make -C ui build-dist` / UI tests.
- Wizard “provision” e2e/config tests (`hack/e2e/test_provision*.sh`, UI
  bare-metal provisioning steps) — those names refer to Enclave provisioning
  flows, not `hack/provision.sh`.

## Alternatives Considered

### Keep `hack/provision.sh` as a documented escape hatch

- Pros: Someone with staged `/tmp/quadlets` artifacts could still install the
  old split layout
- Cons: Undocumented prerequisites; untested; contradicts ADR-008 RPM path;
  ongoing confusion
- Rejected: Incomplete escape hatches are worse than deletion

### Restore full in-tree nginx + quadlet sources and test them in e2e

- Pros: Two real, supported layouts
- Cons: Doubles packaging and e2e surface; API still needs host Enclave/tool
  access; product already standardized on embed
- Rejected: Cost without a current operator requirement

### Leave the script but unmentioned in docs

- Pros: Minimal diff
- Cons: Dead code that looks like a supported path when discovered
- Rejected: Prefer delete over silent dead paths

## Consequences

- `hack/provision.sh` is gone; living docs describe RPM + single unit only.
  ADR-008 stays as history; this ADR rules for the withdrawn §4 clause.
- Operators and e2e use `make rpm` + `make deploy` only.
- Bringing back nginx/quadlet needs a new ADR with in-tree sources, packaging,
  and tests — not restoring `hack/provision.sh` as-is.

## Superseded by

| Clause | Superseding ADR |
|--------|-----------------|
| Context / out of scope (ephemeral Node UI Make targets) | [ADR-010](ADR-010-ui-makefile-api-client.md) Decision §§1 and 4 |
