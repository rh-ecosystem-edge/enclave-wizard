# ADR-011: Vite dev server optional HTTPS from local certs

## Status

Accepted

## Date

2026-12-18

## Context

Local UI work uses Vite with Hot Module Replacement (HMR) (`make dev-ui`,
`make dev-mode`, or Yarn scripts under `ui/`). The Go wizard API serves HTTPS
by default ([ADR-006](ADR-006-auth-and-tls.md)). Contributors sometimes need
the Vite origin on HTTPS too.

Not every contributor has TLS material ready. Forcing HTTPS for every Vite
start adds friction (cert generation, browser trust prompts). The Vite config
in `ui/apps/wizard/config/vite.config.ts` therefore treats HTTPS as optional for the
**dev server only**. Production packaging and the Go HTTPS listener are
unchanged.

## Decision

1. **Optional TLS for Vite** — At startup, Vite looks for a certificate and
   key under `ui/apps/wizard/certs/` (defaults: `server.crt`, `server.key`).
   Paths may be overridden with `VITE_TLS_CERT` and `VITE_TLS_KEY`.
2. **Presence enables HTTPS + secure HMR** — When both files exist (and
   `VITE_HTTP` is not set to `1`), Vite uses TLS and HMR uses `wss` on the
   same port.
3. **Absence defaults to plaintext** — When either file is missing, Vite
   serves HTTP and HMR uses `ws`. Vite does not generate certs.
4. **Explicit plaintext override** — `VITE_HTTP=1` disables TLS even when
   cert files are present.
5. **Local material only** — Dev certs under `certs/` stay out of version
   control (`ui/.gitignore`). Deploy TLS under `/etc/enclave-wizard/tls/`
   stays under [ADR-006](ADR-006-auth-and-tls.md).

## Alternatives Considered

### Always HTTPS for Vite (auto-generate certs on start)

- Pros: One secure default; matches production transport
- Cons: Extra tooling and trust prompts for every developer; slower cold start
- Rejected: Optional files keep the default path simple

### Always HTTP for Vite

- Pros: Zero TLS setup for UI HMR
- Cons: Harder to exercise secure-origin behavior against an HTTPS API
- Rejected: Optional certs cover that case without forcing everyone onto TLS

### Proxy-only TLS (terminate TLS outside Vite)

- Pros: Vite stays HTTP; TLS at a reverse proxy
- Cons: Extra local process; HMR websocket setup is harder
- Rejected: Vite’s built-in `server.https` + HMR protocol switch is enough

## Consequences

- Contributors who want HTTPS HMR place (or point env vars at) a cert/key
  pair; everyone else gets HTTP/ws with no extra steps.
- Docs and smoke scripts that hard-code `https://localhost:3080` must treat
  the scheme as conditional on `certs/` (or overrides).
- Changing defaults (require TLS, or generate certs inside Vite) would
  supersede this ADR.
- HTTPS for the Go wizard process (RPM / Landing Zone deploy) remains governed
  by [ADR-006](ADR-006-auth-and-tls.md). This decision applies only to the Vite
  development server.
