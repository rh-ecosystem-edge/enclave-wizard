##@ Demo Environment

.PHONY: enclave-mock clean-enclave-mock demo-build demo-start demo-stop demo-restart demo

ENCLAVE_MOCK_BRANCH ?= main
ENCLAVE_MOCK_REPO ?= git@github.com:rccrdpccl/enclave.git

enclave-mock:
	python3 hack/enclave-mock/generate-enclave-mock.py \
		--branch $(ENCLAVE_MOCK_BRANCH) \
		--repo $(ENCLAVE_MOCK_REPO)

clean-enclave-mock:
	rm -rf enclave-mock

## Build the binary for demo mode (requires the `dev` build tag).
demo-build:
	$(MAKE) build TAGS=dev

## Start demo in background. SPEED=10 PORT=3443 ENCLAVE_DIR=hack/enclave
demo-start:
	hack/demo/start.sh

## Stop the background demo.
demo-stop:
	hack/demo/stop.sh

## Restart the demo.
demo-restart: demo-stop demo-start

## Build and start demo (one command).
demo: demo-build demo-start
