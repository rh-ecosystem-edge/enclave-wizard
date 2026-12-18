CONTAINER_RUNTIME := $(shell command -v podman 2> /dev/null || command -v docker 2> /dev/null || echo container)
CONTAINER_RUNTIME_BIN_NAME := $(notdir $(CONTAINER_RUNTIME))

.DEFAULT_GOAL := help

.PHONY: help
## Display this help.
help:
	@../hack/make/help.sh $(MAKEFILE_LIST)

.PHONY: api-client _clean-api-client

_clean-api-client:
	rm -rf packages/api-client/src packages/api-client/docs

OPENAPI_GEN_IMAGE ?= quay.io/jkilzi/openapi-generator-cli:7.18.0
OPENAPI_GEN_ARGS ?= generate --generator-key api-client
# Map the host UID/GID into the container so generated files under
# packages/api-client/ stay owned by the invoking user (needed on Linux
# rootless Podman/Docker; harmless on macOS Desktop/machine VirtioFS).
CONTAINER_EXTRA_ARGS := $(if $(filter podman,$(CONTAINER_RUNTIME_BIN_NAME)) \
	,-u $$(id -u):$$(id -g) --userns=keep-id \
	,-u $$(id -u):$$(id -g))

## Generate the TypeScript API client.
api-client: _clean-api-client
	$(CONTAINER_RUNTIME) run --rm \
		--name openapi-generator \
		-v $(CURDIR):/opt/app-root/src/workspace:z \
		$(CONTAINER_EXTRA_ARGS) \
		$(OPENAPI_GEN_IMAGE) $(OPENAPI_GEN_ARGS)

