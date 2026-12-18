BIN_DIR := bin
BINARY := $(BIN_DIR)/enclave-wizard
GO := go
# Keep in sync with .github/workflows/pr.yml (golangci-lint-action version).
GOLANGCI_LINT_VERSION ?= v2.13.2
WIZARD_VERSION ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo dev)
# Also used as the git ref (branch, tag, or commit SHA) to clone for deployment — see `make enclave-tarball`.
ENCLAVE_VERSION ?= $(shell git -C ../enclave rev-parse --short HEAD 2>/dev/null || echo main)
LDFLAGS := -w -s -X main.wizardVersion=$(WIZARD_VERSION) -X main.enclaveVersion=$(ENCLAVE_VERSION)
TAGS := dev
