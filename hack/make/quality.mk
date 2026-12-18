##@ Test & Lint

.PHONY: test lint lint-install setup-githooks tidy generate-schema generate

## Run all Go tests with coverage.
test:
	$(GO) test -cover ./...

## Run golangci-lint.
lint:
	golangci-lint run ./...

##@ Maintenance

## Install golangci-lint (version matches PR CI).
lint-install:
	curl -sSfL https://raw.githubusercontent.com/golangci/golangci-lint/master/install.sh | \
	sh -s -- -b $$(go env GOPATH)/bin $(GOLANGCI_LINT_VERSION)

## Enable hack/git hooks and commit template for this clone.
setup-githooks:
	git config core.hooksPath hack/git/hooks
	git config commit.template hack/git/commit-template

## Run go mod tidy.
tidy:
	$(GO) mod tidy

ENCLAVE_DIR ?= ../enclave

## Generate Go types from enclave JSON schemas.
generate-schema:
	$(GO) run ./cmd/schemagen --enclave-dir $(ENCLAVE_DIR) --output internal/schema/

## Run all code generation.
generate: generate-schema
	$(GO) generate ./...
