---
name: smoke-test
description: Quick smoke test for the wizard UI — run after modifying frontend code, before committing. Checks build, startup, API proxy, and runtime errors.
---

# Enclave Wizard UI Smoke Test

Run after modifying files under `ui/apps/wizard/src/`, after regenerating the API client, or before committing UI changes.

## Steps

### 1. Run unit tests

```bash
cd ui && yarn test
```

All tests must pass.

### 2. Start the stack

From the repo root (preferred, one terminal):

```bash
make dev-all   # API (build-go) + Vite HMR
```

Or two terminals: `make dev-go` and `make dev-ui`.

UI: `https://localhost:3080/wizard` — API: `https://127.0.0.1:3443`

### 3. Check UI serves HTTPS 200

```bash
curl -sk -o /dev/null -w "%{http_code}" https://localhost:3080/wizard
```

Expected: `200`.

### 4. Check API serves HTTPS 200

```bash
curl -sk -o /dev/null -w "%{http_code}" https://127.0.0.1:3443/api/v1/defaults
```

Expected: `200`.

### 5. Check Vite proxy (UI -> API)

```bash
curl -sk -o /dev/null -w "%{http_code}" https://localhost:3080/api/v1/defaults
```

Expected: `200`.

### 6. Check OpenAPI schema

```bash
curl -sk https://localhost:3080/openapi.json | python3 -c "import json,sys; d=json.load(sys.stdin); print('schemas:', len(d.get('components',{}).get('schemas',{})))"
```

Expected: `schemas: N` where N > 0.

### 7. Check HTML shell loads

```bash
curl -sk https://localhost:3080/wizard | grep -c "root"
```

Expected: at least 1.

### 8. Stop the stack

Ctrl-C the `make dev-all` process (or both terminals if you used `dev-go` / `dev-ui`).

## Quick check (tests only)

```bash
cd ui && yarn test && echo "UNIT TESTS PASSED" || echo "UNIT TESTS FAILED"
```
