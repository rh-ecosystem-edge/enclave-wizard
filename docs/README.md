# Enclave Wizard documentation

Docs are split by audience.

## Architecture

| Doc | Purpose |
|-----|---------|
| [Authentication](architecture/authentication.md) | Local admin auth, tokens, and TLS |

## Run / operate

| Doc | Audience |
|-----|----------|
| [Deployment](deployment.md) | Operators who install or deploy the wizard |
| [Enclave config reference](enclave-config.md) | Operators who edit Enclave config |
| [OSAC configuration](osac-configuration.md) | Operators who configure OSAC |

## Contribute / extend

Start at [Contributing](contributing/README.md).

| Doc | Purpose |
|-----|---------|
| [Contributing](contributing/README.md) | Prerequisites, local run, CI, project layout |
| [Testing](testing/README.md) | Wizard vs Enclave test docs |
| [E2E tests](testing/e2e.md) | Remote libvirt e2e and Playwright |
| [Enclave testing](testing/enclave.md) | Links to Enclave lab/CI docs |
| [How to add a wizard field](contributing/how-to/add-field.md) | End-to-end field addition |
| [How to add an experience](contributing/how-to/add-experience.md) | New deployable experience |
| [How to add a plugin](contributing/how-to/add-plugin.md) | New Enclave plugin |
| [How to add an API endpoint](contributing/how-to/add-api-endpoint.md) | New REST endpoint |
| [Recording deployments](contributing/recording-deployment.md) | Demo-mode ansible-runner recordings |
| [Decisions (ADRs)](contributing/decisions/) | As-built architecture decisions (ADR-001–008) |
