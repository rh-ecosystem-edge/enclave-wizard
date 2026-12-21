BIN_DIR := bin
BINARY := $(BIN_DIR)/enclave-wizard
# Keep in sync with .github/workflows/pr.yml (golangci-lint-action version).
GOLANGCI_LINT_VERSION ?= v2.13.2
GOREMAN_VERSION ?= v0.3.19
AIR_VERSION ?= v1.68.0
WIZARD_VERSION ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo dev)
ENCLAVE_DIR ?= ../enclave
ENCLAVE_REPO ?= https://github.com/rh-ecosystem-edge/enclave.git
ENCLAVE_VERSION ?= $(shell git -C $(ENCLAVE_DIR) rev-parse --short HEAD 2>/dev/null || echo main)
LDFLAGS := -w -s -X main.wizardVersion=$(WIZARD_VERSION) -X main.enclaveVersion=$(ENCLAVE_VERSION)
TAGS ?=
