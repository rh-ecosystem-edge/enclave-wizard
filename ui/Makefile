CONTAINER_RUNTIME := $(shell command -v podman 2> /dev/null || command -v docker 2> /dev/null || echo container)

.DEFAULT_GOAL := help

.PHONY: help
## Displays this help
help:
	@../hack/make/help.sh $(MAKEFILE_LIST)

.PHONY: api-client _clean-api-client

_clean-api-client:
	rm -rf packages/api-client/src packages/api-client/docs

OPENAPI_GEN_IMAGE ?= quay.io/jkilzi/openapi-generator-cli:7.18.0
OPENAPI_GEN_ARGS ?= generate --generator-key api-client

## Generates the API client using the provided schema file
api-client: _clean-api-client
	$(CONTAINER_RUNTIME) run --rm \
		--name openapi-generator \
		-v $(CURDIR):/opt/app-root/src/workspace:z \
		$(OPENAPI_GEN_IMAGE) $(OPENAPI_GEN_ARGS)

