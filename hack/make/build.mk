##@ Build

.PHONY: _ensure-bin-dir build-ui build-ui-stub build-go build-linux build clean

_ensure-bin-dir:
	mkdir -p $(BIN_DIR)

## Build UI static assets (yarn).
build-ui:
	cd ui && yarn build:all

## Ensure ui/apps/wizard/dist exists for go:embed (no-op if already present).
build-ui-stub:
	@mkdir -p ui/apps/wizard/dist
	@test -f ui/apps/wizard/dist/index.html || \
		printf '%s\n' '<!DOCTYPE html><html></html>' > ui/apps/wizard/dist/index.html

## Build Go binary only (creates a dist stub if missing).
build-go: _ensure-bin-dir build-ui-stub
	$(GO) build -ldflags="$(LDFLAGS)" -tags "$(TAGS)" -o $(BINARY) ./cmd/wizard

## Cross-compile UI+Go for linux/amd64.
build-linux: _ensure-bin-dir build-ui
	CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
	$(GO) build -ldflags="$(LDFLAGS)" -tags "$(TAGS)" -o $(BINARY) ./cmd/wizard

## Build UI + Go binary.
build: build-ui
	$(MAKE) build-go

## Remove build artifacts.
clean:
	rm -f $(BINARY)
	rm -rf ui/apps/wizard/dist
