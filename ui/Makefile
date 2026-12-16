CONTAINER_RUNTIME := $(shell command -v podman 2> /dev/null || echo docker)
COMPOSE := $(shell command -v podman-compose 2> /dev/null || echo $(CONTAINER_RUNTIME) compose)
IMAGE_OPENAPI_GEN := quay.io/jkilzi/openapi-generator-cli
TAG_OPENAPI_GEN := 7.18.0
IMAGE_NAME := enclave-wizard-ui
ARGS :=

.DEFAULT_GOAL := help

.PHONY: help
## Display this help.
help:
	@../hack/make/help.sh $(MAKEFILE_LIST)

.PHONY: dev build test test-watch api-client check clean fix-selinux \
	dev-detach stop check-fix

##@ Development

## Fix SELinux labels on source files.
# Uses :z (shared) in compose.yaml, but files touched outside containers
# (e.g. by git, editors, or CI) may lose the label. Run this to fix.
fix-selinux:
	@if command -v chcon >/dev/null 2>&1; then \
		chcon -Rt svirt_sandbox_file_t . 2>/dev/null || true; \
	fi

## Start dev stack (wizard-ui + wizard-api).
dev: fix-selinux
	$(COMPOSE) up --build

## Start dev stack in background.
dev-detach: fix-selinux
	$(COMPOSE) up --build -d

## Stop dev stack.
stop:
	$(COMPOSE) down

##@ Build

## Build production container image.
build:
	$(CONTAINER_RUNTIME) build -f Containerfile -t $(IMAGE_NAME) .

##@ Test

## Run tests in container.
test:
	$(CONTAINER_RUNTIME) run --rm \
		-v $(PWD):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn workspace @enclave-wizard-ui/wizard test"

## Run tests in watch mode.
test-watch:
	$(CONTAINER_RUNTIME) run --rm -it \
		-v $(PWD):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn workspace @enclave-wizard-ui/wizard test --watch"

## Run linter.
check:
	$(CONTAINER_RUNTIME) run --rm \
		-v $(PWD):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn check:all"

## Run linter with auto-fix.
check-fix:
	$(CONTAINER_RUNTIME) run --rm \
		-v $(PWD):/app:z -w /app node:24-alpine \
		sh -c "corepack enable && yarn install && yarn check:fix:all"

openapi-generator-cli:
	$(CONTAINER_RUNTIME) run \
		--name openapi-generator-cli \
		--rm \
		-v $(PWD):/opt/app-root/src/workspace:z \
		--userns=keep-id \
		-u $$(id -u):$$(id -g) $(IMAGE_OPENAPI_GEN):$(TAG_OPENAPI_GEN) $(ARGS)

generate:
	$(MAKE) openapi-generator-cli ARGS="generate $(ARGS)"

_clean-api-client:
	rm -rf packages/api-client/src packages/api-client/docs

##@ API client

## Regenerate TypeScript API client from OpenAPI spec.
api-client: _clean-api-client
	$(MAKE) generate ARGS="--generator-key api-client"

##@ Cleanup

## Remove containers, images, node_modules.
clean:
	$(COMPOSE) down --rmi local -v 2>/dev/null || true
	rm -rf out node_modules apps/wizard/dist
	yarn workspaces foreach --all -p run clean 2>/dev/null || true
