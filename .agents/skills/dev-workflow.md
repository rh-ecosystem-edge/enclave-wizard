---
name: dev-workflow
description: Development workflow for enclave-wizard — building, running, testing, demo environment, and local dev modes. Use when building, running, testing, starting demo or dev mode, refreshing the local environment, or when asked about make targets, how to run the project, or how to test changes.
---

# Development Workflow

## Quick Reference

```
make help           # see all available targets
make demo           # build + start demo in background (one command)
make demo-stop      # stop the demo
make demo-restart   # restart the demo
make test           # run Go tests
make build          # build UI + Go binary
make build-go       # Go binary only (stubs dist if missing)
make build-ui-stub  # minimal ui/apps/wizard/dist for go:embed
make lint           # golangci-lint
make dev            # API only (full UI+Go build, enclave-mock, --no-auth)
make dev-go         # API only (Air live reload, enclave-mock, --no-auth)
make dev-ui         # Vite HMR only
make dev-all        # API (Air) + Vite HMR together (goreman)
```

## Demo Environment

The demo environment runs the wizard with fake deploy/validation backends (recorded ansible runs replayed at 10x speed) and no authentication. Ideal for UI development and manual testing.

### Start

```bash
make demo
```

This builds the UI (vite), builds the Go binary with the `dev` tag (enables demo/recording features), and starts the server in the background on `https://localhost:3443`.

### Stop

```bash
make demo-stop
```

### Customize

Environment variables control the demo:

| Variable | Default | Description |
|----------|---------|-------------|
| `SPEED` | `10` | Replay speed multiplier (0=instant, 1=real-time) |
| `PORT` | `3443` | HTTPS port |
| `ENCLAVE_DIR` | `hack/enclave` | Enclave directory path |

Example: `SPEED=0 PORT=4443 make demo`

### How it works

- `hack/demo/start.sh` — starts the wizard in background, writes PID to `/tmp/enclave-wizard-demo.pid`, waits for health check
- `hack/demo/stop.sh` — reads PID file, kills the process, cleans up
- Logs go to `/tmp/enclave-wizard-demo.log`
- TLS certs are auto-generated if missing (`hack/tls/`)
- Demo recordings live in `fixtures/recordings/`
- Experience definitions live in `hack/enclave/experiences/`

## Building

### Full build (UI + backend)

```bash
make build
```

The UI is embedded in the Go binary at build time via `//go:embed`. Changing UI code requires rebuilding both.

### Backend only (Go changes)

```bash
make build-go
```

Skips Yarn. If `ui/apps/wizard/dist` is missing, `build-ui-stub` creates a
minimal `index.html` so `//go:embed` succeeds (same idea as PR CI).
Default `TAGS` is empty (production). Use `TAGS=dev` for demo/recording.

### Linux cross-compile (for deployment)

```bash
make build-linux
```

Runs `build-ui` then a linux/amd64 `go build` without the `dev` tag.
Used by `make rpm` and `make deploy`. For recording/preview builds, pass
`TAGS=dev`.

## Testing

### Go tests

```bash
make test                  # all tests with coverage
go test ./internal/api/... # specific package
go test -race ./...        # with race detector
```

### Frontend tests

```bash
cd ui && yarn test
```

### TypeScript check

```bash
cd ui && yarn build:all
```

## Key Directories

| Path | Purpose |
|------|---------|
| `internal/runner/` | Runner interface + implementations (ansible, replay, recording) |
| `internal/deploy/` | Deployment orchestrator + persistent state |
| `internal/api/` | HTTP handlers (huma framework) |
| `internal/experience/` | Experience loader from YAML |
| `internal/config/` | Config reader/writer (YAML I/O) |
| `ui/apps/wizard/src/` | React frontend (PatternFly 6) |
| `ui/apps/wizard/src/wizard/contexts/` | Split state management (Config, Nav, Catalog) |
| `ui/apps/wizard/src/wizard/hooks/` | Extracted hooks (init, substeps, validation, navigation) |
| `ui/apps/wizard/src/api/` | API hooks (useDeployment, useSSE, useFileUpload, usePluginSchema) |
| `hack/enclave/` | Local enclave dir for demo mode |
| `fixtures/recordings/` | Recorded ansible runs for demo replay |

## Common Tasks

### After modifying a Go file

```bash
make demo-restart    # if demo is running
# or
make test            # run tests first
```

`make dev-go` and `make dev-all` rebuild and restart the API with Air when a `.go` file changes.

### After modifying a UI file

```bash
make demo            # rebuilds UI + binary + restarts
```

### After modifying both

```bash
make demo            # handles everything
```

### Running the real wizard (not demo)

```bash
make run             # requires ../enclave directory with real ansible playbooks
```

## Dev Mode (enclave-mock)

An alternative to demo mode that runs against `enclave-mock/` — noop'd ansible tasks from the real enclave repo. Use this when testing config writes or validation flows (demo mode replays recordings, dev mode runs real playbooks with noop tasks).

| Mode | Command | Backend | Use for |
|------|---------|---------|---------|
| Demo | `make demo` | Recorded replays at 10x speed | UI walkthrough without HMR |
| Dev (API) | `make dev` / `make dev-go` | Noop ansible tasks | Config write, validation, OpenAPI |
| Dev (HMR) | `make dev-all` | Same API + Vite | UI changes with live reload; Go live reload via Air |
| Real | `make run` | Real ansible (requires `../enclave`) | Full integration |

### Setup enclave-mock (first time)

```bash
make enclave-mock
```

To regenerate from a specific branch:
```bash
make clean-enclave-mock
make enclave-mock ENCLAVE_MOCK_BRANCH=<branch>
```

### Start dev mode

```bash
make dev        # API only; full embed build
make dev-go     # API only; Air rebuilds when Go files change
make dev-all    # API (Air) + Vite HMR (one terminal; needs Node/Yarn)
```

API processes run in the foreground with `--no-auth` against `enclave-mock/`.
`make dev-go` and the API process in `make dev-all` use [Air](https://github.com/air-verse/air).
Saving a `.go` file rebuilds and restarts the API.
For two terminals instead of `dev-all`: `make dev-go` and `make dev-ui`.

## Notes

- Prefer an isolated toolchain (distrobox / devcontainer) when the host has no Go/Node — see ADR-012
- The `dev` build tag enables demo/recording runner modes; production builds omit them
- `--no-auth` skips bearer token checks but the login screen still appears in the UI (use any password shown at startup)
- Config validation requires `ansible-runner` which is only available in the real enclave environment
- `enclave-mock/` is gitignored
