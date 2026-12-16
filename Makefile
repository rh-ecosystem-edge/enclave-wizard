BIN_DIR := bin
BINARY := $(BIN_DIR)/enclave-wizard
GO := go
CONTAINER_RUNTIME := $(shell command -v podman 2> /dev/null || echo docker)
# Override or clear for networks that block public DNS (e.g. make build-ui BUILD_UI_DNS_FLAGS=).
BUILD_UI_DNS_FLAGS ?= --dns=1.1.1.1 --dns=8.8.8.8 --dns-search=.
# Keep in sync with .github/workflows/pr.yml (golangci-lint-action version).
GOLANGCI_LINT_VERSION ?= v2.13.2
WIZARD_VERSION ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo dev)
# Also used as the git ref (branch, tag, or commit SHA) to clone for deployment — see `make enclave-tarball`.
ENCLAVE_VERSION ?= $(shell git -C ../enclave rev-parse --short HEAD 2>/dev/null || echo main)
LDFLAGS := -w -s -X main.wizardVersion=$(WIZARD_VERSION) -X main.enclaveVersion=$(ENCLAVE_VERSION)

.DEFAULT_GOAL := help
.DELETE_ON_ERROR:

# Help text colors (disabled when NO_COLOR is set).
ifeq ($(NO_COLOR),)
  C_CYAN  := $(shell printf '\033[36m')
  C_BOLD  := $(shell printf '\033[1m')
  C_RESET := $(shell printf '\033[0m')
endif

.PHONY: help
## Display this help.
help:
	@awk -v c='$(C_CYAN)' -v b='$(C_BOLD)' -v r='$(C_RESET)' \
		'BEGIN { printf "\nUsage:\n  make %s<target>%s\n", c, r } \
		/^##[^@]/ { desc = substr($$0, 3); next } \
		/^##@/ { printf "\n%s%s%s\n", b, substr($$0, 5), r; desc = ""; next } \
		/^[a-zA-Z_0-9\/-]+:/ { \
			if (desc) { \
				target = $$1; sub(/:.*/, "", target); \
				printf "  %s%-20s%s %s\n", c, target, r, desc; \
				desc = ""; \
			} \
		}' $(MAKEFILE_LIST)

.PHONY: build build-go build-linux build-ui run test lint lint-install clean \
tidy deploy teardown generate generate-schema enclave-mock clean-enclave-mock \
run-mock preview deploy-preview bm-emulation bm-emulation-config bm-teardown \
test-config demo-build demo-start demo-stop demo-restart demo dev-ui \
_ensure_bin_dir

##@ Build

# Private: create $(BIN_DIR) before writing $(BINARY).
_ensure_bin_dir:
	mkdir -p $(BIN_DIR)

## Build the frontend (Vite).
build-ui:
	$(CONTAINER_RUNTIME) run --rm $(BUILD_UI_DNS_FLAGS) -v $(PWD)/ui:/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && \
		yarn workspace @enclave-wizard-ui/wizard run -T vite build"

## Build Go binary only (skip UI). TAGS=dev for demo/recording.
build-go: _ensure_bin_dir
	$(GO) build -ldflags="$(LDFLAGS)" -tags "$(TAGS)" -o $(BINARY) .

## Build UI + Go binary.
build: build-ui build-go

build-linux: build-ui _ensure_bin_dir
	rm -f $(BINARY)
	$(CONTAINER_RUNTIME) run --rm -v $(PWD):/app:z -w /app golang:latest \
		sh -c "CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags='$(LDFLAGS)' -tags '$(TAGS)' -o $(BINARY) ."

##@ Run

## Build and run against ../enclave.
run: build
	./$(BINARY) --enclave-dir ../enclave --tls-cert hack/tls/server.crt --tls-key hack/tls/server.key

## Build and run in demo mode (foreground).
run-demo: build-ui _ensure_bin_dir
	$(GO) build -ldflags="$(LDFLAGS)" -tags dev -o $(BINARY) .
	./$(BINARY) --demo-deploy --enclave-dir ../enclave --tls-cert hack/tls/server.crt --tls-key hack/tls/server.key

preview: build-ui _ensure_bin_dir
	$(CONTAINER_RUNTIME) run --rm -v $(PWD):/app:z -w /app golang:latest \
		sh -c "CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags='$(LDFLAGS)' -tags dev -o $(BINARY) ."
	hack/run-preview.sh $(PORT)

##@ Test & Lint

## Run all Go tests with coverage.
test:
	$(GO) test -cover ./...

## Run golangci-lint.
lint:
	golangci-lint run ./...

## Install golangci-lint (version matches PR CI).
lint-install:
	curl -sSfL https://raw.githubusercontent.com/golangci/golangci-lint/master/install.sh | sh -s -- -b $$(go env GOPATH)/bin $(GOLANGCI_LINT_VERSION)

##@ Maintenance

.PHONY: setup-githooks
## Enable hack/git hooks and commit template for this clone.
setup-githooks:
	git config core.hooksPath hack/git/hooks
	git config commit.template hack/git/commit-template

## Remove build artifacts.
clean:
	rm -f $(BINARY)
	rm -rf ui/apps/wizard/dist

## Run go mod tidy.
tidy:
	$(GO) mod tidy

ENCLAVE_DIR ?= ../enclave

## Generate Go types from enclave JSON schemas.
generate-schema:
	$(GO) run ./cmd/schemagen --enclave-dir $(ENCLAVE_DIR) --output internal/schema/

## Run all code generation.
generate: generate-schema
	$(GO) generate ./...

## Build the enclave-wizard RPM package.
rpm: build-linux
	hack/rpm/build-rpm.sh

## Sync plugin defaults from enclave repo into hack/enclave/.
update-enclave-overrides:
	hack/update-enclave-overrides.sh

ENCLAVE_REPO ?= https://github.com/rh-ecosystem-edge/enclave.git

## Clone enclave at ENCLAVE_VERSION (branch/tag/sha) and package it for deployment.
enclave-tarball: update-enclave-overrides
	ENCLAVE_REPO='$(ENCLAVE_REPO)' ENCLAVE_VERSION='$(ENCLAVE_VERSION)' hack/fetch-enclave.sh

##@ Deploy

deploy-preview:
	@test -n "$(TARGET)" || (echo "Usage: make deploy-preview TARGET=root@host [PORT=3443]" && exit 1)
	hack/deploy-preview.sh $(TARGET) $(PORT)

## Build wizard RPM + enclave tarball, then deploy. TARGET=root@host [AUTH=none] [ENCLAVE_VERSION=<branch/tag/sha>]
deploy: rpm enclave-tarball
	@test -n '$(TARGET)' || (echo "Usage: make deploy TARGET=root@host [AUTH=none]" && exit 1)
	AUTH='$(AUTH)' hack/deploy-wizard '$(TARGET)'

teardown:
	@test -n "$(TARGET)" || (echo "Usage: make teardown TARGET=root@host" && exit 1)
	hack/teardown-wizard $(TARGET)

e2e: rpm
	@test -n "$(TARGET)" || (echo "Usage: make e2e TARGET=root@host" && exit 1)
	hack/e2e/run-e2e.sh --host $(TARGET)

e2e-rerun:
	@test -n "$(TARGET)" || (echo "Usage: make e2e-rerun TARGET=root@host" && exit 1)
	hack/e2e/run-e2e.sh --host $(TARGET) --skip-deploy --skip-teardown

e2e-browser:
	@test -n "$(WIZARD_URL)" || (echo "Usage: make e2e-browser WIZARD_URL=https://localhost:3443" && exit 1)
	cd ui/apps/wizard-e2e && WIZARD_URL=$(WIZARD_URL) yarn e2e

e2e-full: rpm
	@test -n "$(TARGET)" || (echo "Usage: make e2e-full TARGET=root@host" && exit 1)
	hack/e2e/run-e2e.sh --host $(TARGET)
	$(MAKE) e2e-browser WIZARD_URL=https://$(shell echo $(TARGET) | cut -d@ -f2):3443

bm-emulation:
	@test -n "$(TARGET)" || (echo "Usage: make bm-emulation TARGET=root@host" && exit 1)
	hack/infra/bm-emulation.sh --host $(TARGET)

test-config:
	@test -n '$(TARGET)' || (echo "Usage: make test-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json MANIFEST=/path/to/manifest.zip" && exit 1)
	@test -n '$(PULL_SECRET)' || (echo "Usage: make test-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json MANIFEST=/path/to/manifest.zip" && exit 1)
	@test -n '$(MANIFEST)' || (echo "Usage: make test-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json MANIFEST=/path/to/manifest.zip" && exit 1)
	hack/infra/test-config.sh --host '$(TARGET)' --pull-secret '$(PULL_SECRET)' --manifest '$(MANIFEST)'

bm-emulation-config:
	@test -n '$(TARGET)' || (echo "Usage: make bm-emulation-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json" && exit 1)
	@test -n '$(PULL_SECRET)' || (echo "Usage: make bm-emulation-config TARGET=root@host PULL_SECRET=/path/to/pull-secret.json" && exit 1)
	hack/infra/bm-emulation-config.sh --host '$(TARGET)' --pull-secret '$(PULL_SECRET)'

save-remote-config:
	@test -n '$(TARGET)' || (echo "Usage: make save-remote-config TARGET=root@host" && exit 1)
	hack/infra/save-remote-config.sh --host '$(TARGET)'

restore-remote-config:
	@test -n '$(TARGET)' || (echo "Usage: make restore-remote-config TARGET=root@host" && exit 1)
	hack/infra/restore-remote-config.sh --host '$(TARGET)'

sanity-check:
	@test -n '$(TARGET)' || (echo "Usage: make sanity-check TARGET=root@host" && exit 1)
	hack/infra/sanity-check.sh --host '$(TARGET)'

bm-teardown:
	@test -n "$(TARGET)" || (echo "Usage: make bm-teardown TARGET=root@host" && exit 1)
	hack/infra/bm-teardown.sh --host $(TARGET)

ENCLAVE_MOCK_BRANCH ?= main
ENCLAVE_MOCK_REPO ?= git@github.com:rccrdpccl/enclave.git

enclave-mock:
	python3 hack/generate-enclave-mock.py \
		--branch $(ENCLAVE_MOCK_BRANCH) \
		--repo $(ENCLAVE_MOCK_REPO)

clean-enclave-mock:
	rm -rf enclave-mock

run-mock: build
	./$(BINARY) --enclave-dir enclave-mock \
		--tls-cert hack/tls/server.crt --tls-key hack/tls/server.key

WIZARD_TLS_CERT_DEFAULT := hack/tls/server.crt
WIZARD_TLS_KEY_DEFAULT := hack/tls/server.key
WIZARD_TLS_CERT ?= $(WIZARD_TLS_CERT_DEFAULT)
WIZARD_TLS_KEY ?= $(WIZARD_TLS_KEY_DEFAULT)
WIZARD_DEV_FLAGS := --no-auth --enclave-dir enclave-mock \
	--password-file /tmp/enclave-wizard-dev-pass \
	--tls-cert $(WIZARD_TLS_CERT) --tls-key $(WIZARD_TLS_KEY)

# Requires openssl on PATH for expiry checks. Missing openssl never overwrites an
# existing cert/key pair. Overridden WIZARD_TLS_* paths are never regenerated.
ensure-dev-certs:
	@mkdir -p hack/tls
	@cert="$(WIZARD_TLS_CERT)"; key="$(WIZARD_TLS_KEY)"; \
	default_cert="$(WIZARD_TLS_CERT_DEFAULT)"; default_key="$(WIZARD_TLS_KEY_DEFAULT)"; \
	if [ ! -f "$$cert" ] || [ ! -f "$$key" ]; then \
		$(GO) run . generate-cert --cert "$$cert" --key "$$key"; \
	elif ! command -v openssl >/dev/null 2>&1; then \
		echo "warning: openssl not found; skipping TLS expiry check for $$cert" >&2; \
	elif ! openssl x509 -in "$$cert" -noout -checkend 0 >/dev/null 2>&1; then \
		if [ "$$cert" = "$$default_cert" ] && [ "$$key" = "$$default_key" ]; then \
			$(GO) run . generate-cert --cert "$$cert" --key "$$key"; \
		else \
			echo "error: overridden TLS certificate has expired: $$cert" >&2; \
			echo "Renew it, or unset WIZARD_TLS_CERT/WIZARD_TLS_KEY to use generated defaults." >&2; \
			exit 1; \
		fi; \
	fi

VITE_PORT ?= 3080
API_PROXY_TARGET ?= https://127.0.0.1:3443

## Run API + Vite (HMR). UI: https://localhost:$(VITE_PORT)/wizard (hack/tls certs).
dev-ui: ensure-dev-certs
	cd ui \
	&& yarn install \
	&& API_PROXY_TARGET=$(API_PROXY_TARGET) \
		VITE_PORT=$(VITE_PORT) \
		VITE_TLS_CERT=$(abspath $(WIZARD_TLS_CERT)) \
		VITE_TLS_KEY=$(abspath $(WIZARD_TLS_KEY)) \
		yarn run start

## Build and run API (no-auth, enclave-mock); invoked by dev-ui for the API process.
dev: _ensure_bin_dir
	$(GO) build -ldflags="$(LDFLAGS)" -tags dev -o $(BINARY) .
	./$(BINARY) $(WIZARD_DEV_FLAGS)

##@ Demo Environment

## Build the binary for demo mode.
demo-build: build-ui _ensure_bin_dir
	$(GO) build -ldflags="$(LDFLAGS)" -tags dev -o $(BINARY) .

## Start demo in background. SPEED=10 PORT=3443 ENCLAVE_DIR=hack/enclave
demo-start:
	hack/demo-start.sh

## Stop the background demo.
demo-stop:
	hack/demo-stop.sh

## Restart the demo.
demo-restart: demo-stop demo-start

## Build and start demo (one command).
demo: demo-build demo-start
