# Contributing to Enclave Wizard

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Go | 1.25+ | Match `go.mod`. Newer host toolchains are fine; Go may download the module toolchain via `GOTOOLCHAIN=auto` |
| Node | 24 | Required for Yarn UI work (`cd ui && yarn …`, Vite HMR via `make dev-ui`) |
| golangci-lint | v2.13.2 | Same pin as PR CI; install with `make lint-install` |
| Podman (or Docker) | latest | `cd ui && make api-client`, RPM packaging |
| make | any | GNU Make |
| openssl | any | TLS cert expiry checks in `make ensure-dev-certs`. If missing, existing cert/key pairs are left unchanged |
| ansible-runner | 2.4.3+ | Required for `internal/runner` Go tests; otherwise those tests skip. Example: `uv tool install ansible-runner` |
| ansible-core | 2.21.7+ | Provides `ansible-playbook` (Python 3.12+). Example: `uv tool install --python 3.12 'ansible-core>=2.21.7'` |

You may install these on the host, or run them inside a **distrobox** or
**devcontainer** with the same pinned versions. See
[ADR-012](docs/decisions/ADR-012-contributor-isolated-toolchains.md).

### Git hooks and commit template

```bash
make setup-githooks
```

| Setting | Value | Purpose |
|---------|-------|---------|
| `core.hooksPath` | `hack/git/hooks/` | Appends `Assisted-by:` when missing |
| `commit.template` | `hack/git/commit-template` | Subject / Why / Notes skeleton |

Edit a copy of [`hack/git/commit-template`](hack/git/commit-template), then:

```bash
git commit -F /tmp/commitmsg --cleanup=strip
```

`--cleanup=strip` drops `#` instruction lines. Plain `git commit -m "..."` skips the template.

Override the Assisted-by name when auto-detection is wrong:

```bash
ASSISTED_BY='Cursor' git commit -F /tmp/commitmsg --cleanup=strip
```

## Project structure

```
enclave-wizard/
  cmd/wizard/                      # Entry point, huma API wiring
  internal/
    api/                           # HTTP handlers (huma)
    models/                        # Go structs → OpenAPI → TypeScript
    config/                        # YAML reader/writer for enclave config
    plugins/                       # Plugin discovery and registry
    experience/                    # Experience loader
    deploy/                        # Deployer + state machine
    runner/                        # ansible-runner integration
    validation/                    # Config validation via Ansible
  ui/
    apps/wizard/                   # React SPA (PatternFly 6, Vite)
      src/schema/                  # Schema-driven form rendering
      src/wizard/                  # Wizard steps, experiences, flavors
      e2e/                         # Playwright browser tests
    packages/api-client/           # Generated TypeScript API client
  enclave-mock/                    # Fake enclave directory for local dev
  hack/                            # Deploy, RPM, e2e, infra, git hooks
```

## Running locally

All three modes serve `https://localhost:3443`.

### Demo mode (recorded ansible-runner replay)

```bash
make demo
```

Builds with the `dev` tag and `--demo-deploy`. Background process; stop with `make demo-stop`. Tune speed with `SPEED=10`.

### Dev mode (no auth, enclave-mock)

```bash
make dev
```

Builds with the `dev` tag against `enclave-mock/` with `--no-auth`. Generates self-signed TLS certs if missing. Foreground — Ctrl-C to stop.

### Real mode (needs a real enclave directory)

```bash
make run
```

Runs against `../enclave` (schemas, playbooks, and config required).

## UI development

Yarn scripts in [`ui/package.json`](ui/package.json) are the source of truth for
UI work. [`ui/Makefile`](ui/Makefile) regenerates the OpenAPI TypeScript client
([ADR-010](docs/decisions/ADR-010-ui-makefile-api-client.md)); see
`cd ui && make help`.

| Goal | Command |
|------|---------|
| Vite HMR + API | `make dev-ui` |
| Production UI assets | `cd ui && yarn build:all` |
| UI lint / test | `cd ui && yarn check` / `yarn test` |
| Regenerate API client | `cd ui && make api-client` |

## Continuous Integration

See [ADR-001](docs/decisions/ADR-001-github-actions-ci.md).

| Workflow | When | What |
|----------|------|------|
| `.github/workflows/pr.yml` | PR to `main` | Path-aware UI and/or Go quality; docs-only skips stack jobs |
| `.github/workflows/release.yml` | GitHub Release / manual | Stub only (full release pipeline TBD) |

Require the **`ci`** status check on the `main` ruleset (aggregator over path-skipped jobs). Do not require `ui` / `go` individually.

Fork PRs that add new workflows may need a maintainer to **Approve and run workflows** once.

### Local commands that match PR CI

```bash
# Go
make lint-install   # once
make lint
make test
make build          # UI + Go → bin/enclave-wizard

# UI — host Yarn (Node 24 on PATH; matches PR CI)
cd ui && yarn install && yarn check && yarn build:all && yarn test
```

`internal/runner` tests need `ansible-runner` and `ansible-playbook` on PATH.
Missing `ansible-runner` skips those tests; missing `ansible-playbook` fails with exit 127.

## E2E tests

```bash
make e2e TARGET=root@myhost                          # build RPM, deploy, test
make e2e-rerun TARGET=root@myhost                    # tests only
make e2e-browser WIZARD_URL=https://myhost:3443      # Playwright
```

Details: [E2E tests](docs/testing/e2e.md).

## Build and deploy

```bash
make build          # UI + Go binary (host arch)
make build-linux    # Cross-compile for linux/amd64
make rpm            # RPM package (calls build-linux)
make deploy TARGET=root@myhost            # with auth
make deploy TARGET=root@myhost AUTH=none  # without auth
```

See [How to deploy](docs/how-to/deploy.md).

## Docs

See [docs/README.md](docs/README.md).

## Agent instructions

- Shared rules: [`AGENTS.md`](AGENTS.md) (`CLAUDE.md` imports it).
- Shared skills: [`.claude/skills/`](.claude/skills/).
- Do not commit personal plugins or skill packs.

Use gitignored `AGENTS.local.md` only as a short **When → Use** index to your
personal skills (do not paste skill bodies into the repo):

| When... | Use... |
|---------|--------|
| Opening or reviewing a PR | `pull-request-workflow` |
| Searching Slack for prior discussion | `search-slack` |
