##@ Package

.PHONY: rpm update-enclave-overrides enclave-tarball

## Build the enclave-wizard RPM package.
rpm: build-linux
	hack/rpm/build-rpm.sh

## Sync plugin defaults from enclave repo into hack/enclave/.
update-enclave-overrides:
	ENCLAVE_DIR='$(ENCLAVE_DIR)' hack/update-enclave-overrides.sh

## Clone enclave at ENCLAVE_VERSION (branch/tag/sha) and package it for deployment.
enclave-tarball: update-enclave-overrides
	ENCLAVE_REPO='$(ENCLAVE_REPO)' ENCLAVE_VERSION='$(ENCLAVE_VERSION)' hack/fetch-enclave.sh
