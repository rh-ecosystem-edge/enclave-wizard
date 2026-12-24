##@ Infra

.PHONY: bm-emulation test-config bm-emulation-config save-remote-config \
	restore-remote-config sanity-check bm-teardown

## Emulate bare-metal hosts. TARGET=root@host
bm-emulation:
	@test -n "$(TARGET)" || (echo "Usage: make bm-emulation TARGET=root@host" && exit 1)
	hack/infra/bm-emulation.sh --host $(TARGET)

## Apply test config on the wizard VM. TARGET=… PULL_SECRET=… MANIFEST=…
test-config:
	@test -n '$(TARGET)' || (echo "Usage: make test-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json MANIFEST=/path/to/manifest.zip" && exit 1)
	@test -n '$(PULL_SECRET)' || (echo "Usage: make test-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json MANIFEST=/path/to/manifest.zip" && exit 1)
	@test -n '$(MANIFEST)' || (echo "Usage: make test-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json MANIFEST=/path/to/manifest.zip" && exit 1)
	hack/infra/test-config.sh --host '$(TARGET)' --pull-secret '$(PULL_SECRET)' --manifest '$(MANIFEST)'

## Configure BM emulation after deploy. TARGET=… PULL_SECRET=…
bm-emulation-config:
	@test -n '$(TARGET)' || (echo "Usage: make bm-emulation-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json" && exit 1)
	@test -n '$(PULL_SECRET)' || (echo "Usage: make bm-emulation-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json" && exit 1)
	hack/infra/bm-emulation-config.sh --host '$(TARGET)' --pull-secret '$(PULL_SECRET)'

## Save remote wizard config. TARGET=root@host
save-remote-config:
	@test -n '$(TARGET)' || (echo "Usage: make save-remote-config TARGET=root@host" && exit 1)
	hack/infra/save-remote-config.sh --host '$(TARGET)'

## Restore remote wizard config. TARGET=root@host
restore-remote-config:
	@test -n '$(TARGET)' || (echo "Usage: make restore-remote-config TARGET=root@host" && exit 1)
	hack/infra/restore-remote-config.sh --host '$(TARGET)'

## Run remote sanity checks. TARGET=root@host
sanity-check:
	@test -n '$(TARGET)' || (echo "Usage: make sanity-check TARGET=root@host" && exit 1)
	hack/infra/sanity-check.sh --host '$(TARGET)'

## Tear down BM emulation (not the wizard VM). TARGET=root@host
bm-teardown:
	@test -n "$(TARGET)" || (echo "Usage: make bm-teardown TARGET=root@host" && exit 1)
	hack/infra/bm-teardown.sh --host $(TARGET)
