##@ Deploy

.PHONY: deploy-preview deploy teardown e2e e2e-rerun e2e-browser e2e-full

## Deploy a preview build. TARGET=root@host [PORT=3443]
deploy-preview:
	@test -n "$(TARGET)" || (echo "Usage: make deploy-preview TARGET=root@host [PORT=3443]" && exit 1)
	hack/deploy-preview.sh $(TARGET) $(PORT)

## Build wizard RPM + enclave tarball, then deploy. TARGET=root@host [AUTH=none] [ENCLAVE_VERSION=<branch/tag/sha>]
deploy: rpm enclave-tarball
	@test -n '$(TARGET)' || (echo "Usage: make deploy TARGET=root@host [AUTH=none]" && exit 1)
	AUTH='$(AUTH)' hack/deploy-wizard.sh '$(TARGET)'

## Tear down a remote deploy. TARGET=root@host
teardown:
	@test -n "$(TARGET)" || (echo "Usage: make teardown TARGET=root@host" && exit 1)
	hack/teardown-wizard.sh $(TARGET)

## Build RPM, deploy, and run e2e. TARGET=root@host
e2e: rpm
	@test -n "$(TARGET)" || (echo "Usage: make e2e TARGET=root@host" && exit 1)
	hack/e2e/run-e2e.sh --host $(TARGET)

## Re-run e2e without deploy/teardown. TARGET=root@host
e2e-rerun:
	@test -n "$(TARGET)" || (echo "Usage: make e2e-rerun TARGET=root@host" && exit 1)
	hack/e2e/run-e2e.sh --host $(TARGET) --skip-deploy --skip-teardown

## Playwright browser e2e. WIZARD_URL=https://host:3443
e2e-browser:
	@test -n "$(WIZARD_URL)" || (echo "Usage: make e2e-browser WIZARD_URL=https://localhost:3443" && exit 1)
	cd ui/apps/wizard-e2e && WIZARD_URL=$(WIZARD_URL) yarn e2e

## Full e2e then browser tests. TARGET=root@host
e2e-full: rpm
	@test -n "$(TARGET)" || (echo "Usage: make e2e-full TARGET=root@host" && exit 1)
	hack/e2e/run-e2e.sh --host $(TARGET)
	$(MAKE) e2e-browser WIZARD_URL=https://$(shell echo $(TARGET) | cut -d@ -f2):3443
