include hack/make/common.mk

.DEFAULT_GOAL := help
.DELETE_ON_ERROR:

.PHONY: help
## Display this help.
help:
	@hack/make/help.sh $(MAKEFILE_LIST)

include hack/make/build.mk
include hack/make/run.mk
include hack/make/quality.mk
include hack/make/package.mk
include hack/make/deploy.mk
include hack/make/infra.mk
include hack/make/demo.mk
