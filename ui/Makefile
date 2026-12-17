CONTAINER_RUNTIME := $(shell command -v podman 2> /dev/null || command -v docker 2> /dev/null || echo container)
CONTAINER_RUNTIME_BIN_NAME := $(notdir $(CONTAINER_RUNTIME))
IMAGE_NODEJS ?= node:24-alpine

.DEFAULT_GOAL := help

.PHONY: help
## Displays this help
help:
	@../hack/make/help.sh $(MAKEFILE_LIST)

.PHONY: build check test dev-server api-client

## Builds the UI, assets are saved to apps/wizard/dist
build:
	$(CONTAINER_RUNTIME) run --rm \
		--name wizard-fe_build \
		-v $(CURDIR):/app:z -w /app $(IMAGE_NODEJS) \
		sh -c "corepack enable && yarn install && yarn run build:all"

## Runs Biome (linter & formatter)
check:
	$(CONTAINER_RUNTIME) run --rm \
		--name wizard-fe_check \
		-v $(CURDIR):/app:z -w /app $(IMAGE_NODEJS) \
		sh -c "corepack enable && yarn install && yarn run check:all"

## Runs unit tests
test:
	$(CONTAINER_RUNTIME) run --rm \
		--name wizard-fe_test \
		-v $(CURDIR):/app:z -w /app $(IMAGE_NODEJS) \
		sh -c "corepack enable && yarn install && yarn run test:all"

API_HOST := $(if $(filter docker,$(CONTAINER_RUNTIME_BIN_NAME)) \
	,host.docker.internal \
	,host.containers.internal)
API_PORT ?= 3443
API_URL ?= https://$(API_HOST):$(API_PORT)
VITE_PORT ?= 3080
VITE_TLS_CERT ?= $(CURDIR)/hack/tls/server.crt
VITE_TLS_KEY ?= $(CURDIR)/hack/tls/server.key

## Starts the UI dev-server
dev-server:
	$(CONTAINER_RUNTIME) run -it --rm \
		--name wizard-fe_dev-server \
		-e CI=yes \
		-e VITE_TLS_CERT=$(VITE_TLS_CERT) \
		-e VITE_TLS_KEY=$(VITE_TLS_KEY) \
		-e VITE_PORT=$(VITE_PORT) \
		-e API_PROXY_TARGET=$(API_URL) \
		-p $(VITE_PORT):$(VITE_PORT) \
		-v $(CURDIR):/app:z -w /app $(IMAGE_NODEJS) \
		sh -c "corepack enable && yarn install && yarn workspace @enclave-wizard-ui/wizard start"


_clean-api-client:
	rm -rf packages/api-client/src packages/api-client/docs

OPENAPI_GEN_IMAGE ?= quay.io/jkilzi/openapi-generator-cli
OPENAPI_GEN_TAG ?= 7.18.0
OPENAPI_GEN_ARGS ?= generate --generator-key api-client
CONTAINER_EXTRA_ARGS := $(if $(filter podman,$(CONTAINER_RUNTIME_BIN_NAME)) \
	,-u $$(id -u):$$(id -g) --userns=keep-id \
	,-u $$(id -u):$$(id -g))

## Generates the API client using the provided schema file
api-client: _clean-api-client
	$(CONTAINER_RUNTIME) run --rm \
		--name openapi-generator \
		-v $(CURDIR):/opt/app-root/src/workspace:z \
		$(CONTAINER_EXTRA_ARGS) \
		$(OPENAPI_GEN_IMAGE):$(OPENAPI_GEN_TAG) $(OPENAPI_GEN_ARGS)

