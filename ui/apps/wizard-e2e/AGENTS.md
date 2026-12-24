# Wizard E2E — agent instructions

These rules supplement the repository-level `AGENTS.md` for changes below
`ui/apps/wizard-e2e/`.

## Preserve the public test interface

External automation depends on the following contracts. Do not rename, remove,
or change their behavior without updating every known caller and obtaining
explicit approval:

- `make e2e-browser WIZARD_URL=...`
- The package scripts `yarn e2e`, `yarn e2e:headed`, and `yarn e2e:demo`
- `config/playwright.config.ts` and its `chromium`, `demo`, and `recording`
  project names
- Existing spec paths and test titles. In particular,
  `hack/infra/deploy-with-recording.sh` selects the test named
  `fill wizard from demo-params` with `--grep`.
- Environment variables used by this suite: `WIZARD_URL`, `WIZARD_PASSWORD`,
  `PULL_SECRET`, `SSH_PUB_KEY`, `AAP_MANIFEST`, and `SKIP_PAUSE`.

When reorganizing internals, keep a compatibility wrapper at the old import
path until all in-repository callers have migrated. In particular, preserve
`helpers/wizard-page.ts` as a delegating facade when its implementation moves.

## Test architecture

Organize new code by responsibility:

| Location | Owns |
|---|---|
| `pages/` | One UI area per page object: locators, actions, and UI state queries |
| `flows/` | Reusable multi-step user journeys composed from page objects |
| `data/builders/` and `data/scenarios/` | Typed input builders, defaults, and named scenario data |
| `ui/packages/api-client/` | Generated typed client for documented wizard API contracts |
| `fixtures/` | Typed Playwright fixtures, setup, and controlled test isolation |
| `tests/` | Scenario intent and assertions only |

Keep the existing `helpers/` directory only for compatibility or small
cross-cutting utilities. Do not add new screen-specific selectors to specs or
grow `WizardPage` with new feature behavior; add or extend the corresponding
page object instead.

Page objects may expose meaningful domain actions such as `fillHubCluster()` or
`selectInventoryBackend()`. They must not contain cross-step scenario policy;
put that policy in a flow.

## HTTP API coverage

- Use the generated `@enclave-wizard-ui/api-client` package for documented API
  endpoints and its generated request/response types. Do not create a second
  endpoint client, duplicate generated models, or hand-maintain endpoint paths
  in this project.
- Before importing that package in this workspace, declare it as a workspace
  dependency in `package.json`; do not rely on an undeclared transitive
  dependency.
- Use Playwright's `APIRequestContext` directly only for test setup or where a
  test must inspect transport behavior such as an unauthenticated non-2xx
  response that the generated client deliberately throws for.
- When an API is not implemented, mock the browser request with
  `page.route()` in the specific UI test. Do not add simulated methods to a
  production-named API client or assertions that only test hard-coded fake
  return values.
- Update the OpenAPI definition and regenerate `ui/packages/api-client/` when
  an endpoint contract changes; then update E2E tests to use that client.

## Reliability and isolation

- Prefer role, label, and test-id locators. Use CSS or ID selectors only when
  the application has no stable accessible contract.
- Prefer Playwright's auto-waiting and assertion waits over arbitrary
  `waitForTimeout` calls. A fixed wait requires a brief reason in a comment.
- Tests that change server-side configuration must state their isolation
  strategy. Browser-only fresh configuration routes do not undo a real API
  write.
- Keep tests independently runnable and deterministic. Put repeated cluster
  and credential fixtures in typed builders or scenario data rather than
  duplicating them across specs.
- Keep UI mocks local to the test that needs them, with their scope and reason
  visible in the test setup.

## Validation

Use the existing interfaces; do not invent Make targets. For Playwright work,
run the narrowest relevant command from `ui/apps/wizard-e2e/` first, then use
the documented `make e2e-browser WIZARD_URL=...` flow when a reachable wizard
environment is available. See `docs/contributing/testing.md` for setup and
execution requirements.
