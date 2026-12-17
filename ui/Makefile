CONTAINER_RUNTIME := $(shell command -v podman 2> /dev/null || echo docker)
# Override or clear for networks that block public DNS (e.g. make build-dist BUILD_UI_DNS_FLAGS=).
BUILD_UI_DNS_FLAGS ?= --dns=1.1.1.1 --dns=8.8.8.8 --dns-search=.
IMAGE_OPENAPI_GEN := quay.io/jkilzi/openapi-generator-cli
TAG_OPENAPI_GEN := 7.18.0
ARGS :=

.DEFAULT_GOAL := help

.PHONY: help
## Display this help.
help:
	@../hack/make/help.sh $(MAKEFILE_LIST)

REPO_ROOT := $(abspath $(CURDIR)/..)
VITE_PORT ?= 3080
API_PROXY_TARGET ?= https://127.0.0.1:3443
# Paths relative to repo root (or absolute).
WIZARD_TLS_CERT ?= hack/tls/server.crt
WIZARD_TLS_KEY ?= hack/tls/server.key

.PHONY: build-dist dev-ui test test-watch api-client check clean check-fix \
	openapi-generator-cli generate

##@ Development

## Vite HMR + API via yarn start (needs host Node; VITE_PORT default 3080).
dev-ui:
	$(MAKE) -C $(REPO_ROOT) ensure-dev-certs \
		WIZARD_TLS_CERT="$(WIZARD_TLS_CERT)" \
		WIZARD_TLS_KEY="$(WIZARD_TLS_KEY)"
	yarn install
	@cert="$(WIZARD_TLS_CERT)"; key="$(WIZARD_TLS_KEY)"; \
	case "$$cert" in /*) ;; *) cert="$(REPO_ROOT)/$$cert" ;; esac; \
	case "$$key" in /*) ;; *) key="$(REPO_ROOT)/$$key" ;; esac; \
	API_PROXY_TARGET=$(API_PROXY_TARGET) \
		VITE_PORT=$(VITE_PORT) \
		VITE_TLS_CERT="$$cert" \
		VITE_TLS_KEY="$$key" \
		yarn run start

##@ Build

## Production Vite assets to apps/wizard/dist (wizard vite build).
build-dist:
	$(CONTAINER_RUNTIME) run --rm $(BUILD_UI_DNS_FLAGS) -v $(CURDIR):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && \
		yarn workspace @enclave-wizard-ui/wizard run -T vite build"

##@ Test & lint

## Unit tests (yarn test:all).
test:
	$(CONTAINER_RUNTIME) run --rm \
		-v $(CURDIR):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn workspace @enclave-wizard-ui/wizard test"

## Unit tests in watch mode (wizard test:watch).
test-watch:
	$(CONTAINER_RUNTIME) run --rm -it \
		-v $(CURDIR):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn workspace @enclave-wizard-ui/wizard test --watch"

## Biome lint (yarn check:all).
check:
	$(CONTAINER_RUNTIME) run --rm \
		-v $(CURDIR):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn check:all"

## Biome lint with auto-fix (yarn check:fix:all).
check-fix:
	$(CONTAINER_RUNTIME) run --rm \
		-v $(CURDIR):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn check:fix:all"

##@ API client

## Run openapi-generator-cli in a container (ARGS=...).
openapi-generator-cli:
	$(CONTAINER_RUNTIME) run \
		--name openapi-generator-cli \
		--rm \
		-v $(CURDIR):/opt/app-root/src/workspace:z \
		--userns=keep-id \
		-u $$(id -u):$$(id -g) $(IMAGE_OPENAPI_GEN):$(TAG_OPENAPI_GEN) $(ARGS)

## openapi-generator-cli generate (ARGS=...).
generate:
	$(MAKE) openapi-generator-cli ARGS="generate $(ARGS)"

_clean-api-client:
	rm -rf packages/api-client/src packages/api-client/docs

## Regenerate TypeScript API client from OpenAPI.
api-client: _clean-api-client
	$(MAKE) generate ARGS="--generator-key api-client"

##@ Cleanup

## Remove dist, out, and node_modules (yarn clean:all; needs host Yarn).
clean:
	rm -rf out node_modules apps/wizard/dist
	yarn workspaces foreach --all -p run clean 2>/dev/null || true
