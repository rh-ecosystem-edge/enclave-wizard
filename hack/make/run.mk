##@ Run

.PHONY: run run-demo preview run-mock ensure-dev-certs dev-ui dev dev-go dev-mode

## Build and run against ENCLAVE_DIR.
run: build
	./$(BINARY) --enclave-dir $(ENCLAVE_DIR) --tls-cert hack/tls/server.crt --tls-key hack/tls/server.key

## Build and run in demo mode (foreground).
run-demo:
	$(MAKE) build TAGS=dev
	./$(BINARY) --demo-deploy --enclave-dir $(ENCLAVE_DIR) --tls-cert hack/tls/server.crt --tls-key hack/tls/server.key

preview:
	$(MAKE) build-linux TAGS=dev
	ENCLAVE_DIR='$(ENCLAVE_DIR)' hack/run-preview.sh $(PORT)

run-mock: build
	./$(BINARY) --enclave-dir enclave-mock \
		--tls-cert hack/tls/server.crt --tls-key hack/tls/server.key

WIZARD_TLS_CERT_DEFAULT := hack/tls/server.crt
WIZARD_TLS_KEY_DEFAULT := hack/tls/server.key
WIZARD_TLS_CERT ?= $(WIZARD_TLS_CERT_DEFAULT)
WIZARD_TLS_KEY ?= $(WIZARD_TLS_KEY_DEFAULT)
WIZARD_DEV_FLAGS := --no-auth --enclave-dir enclave-mock \
	--password-file /tmp/enclave-wizard-dev-pass \
	--tls-cert $(WIZARD_TLS_CERT) --tls-key $(WIZARD_TLS_KEY)

## Ensure local TLS cert/key exist (generate defaults; renew expired defaults only).
ensure-dev-certs: build-ui-stub
	@mkdir -p hack/tls
	@cert="$(WIZARD_TLS_CERT)"; key="$(WIZARD_TLS_KEY)"; \
	default_cert="$(WIZARD_TLS_CERT_DEFAULT)"; default_key="$(WIZARD_TLS_KEY_DEFAULT)"; \
	if [ ! -f "$$cert" ] || [ ! -f "$$key" ]; then \
		go run ./cmd/wizard generate-cert --cert "$$cert" --key "$$key"; \
	elif ! command -v openssl >/dev/null 2>&1; then \
		echo "warning: openssl not found; skipping TLS expiry check for $$cert" >&2; \
	elif ! openssl x509 -in "$$cert" -noout -checkend 0 >/dev/null 2>&1; then \
		if [ "$$cert" = "$$default_cert" ] && [ "$$key" = "$$default_key" ]; then \
			go run ./cmd/wizard generate-cert --cert "$$cert" --key "$$key"; \
		else \
			echo "error: overridden TLS certificate has expired: $$cert" >&2; \
			echo "Renew it, or unset WIZARD_TLS_CERT/WIZARD_TLS_KEY to use generated defaults." >&2; \
			exit 1; \
		fi; \
	fi

VITE_PORT ?= 3080
API_PROXY_TARGET ?= https://127.0.0.1:3443

## Run Vite HMR (API: make dev or make dev-go in another terminal).
## Pass absolute TLS paths: Yarn runs under ui/, so repo-relative hack/tls/* would miss.
dev-ui: ensure-dev-certs
	cd ui && \
	API_PROXY_TARGET="$(API_PROXY_TARGET)" \
	VITE_TLS_CERT="$(abspath $(WIZARD_TLS_CERT))" \
	VITE_TLS_KEY="$(abspath $(WIZARD_TLS_KEY))" \
	VITE_PORT="$(VITE_PORT)" \
	yarn start

## Build UI+Go and run API (no-auth, enclave-mock).
dev: ensure-dev-certs
	$(MAKE) build TAGS=dev
	./$(BINARY) $(WIZARD_DEV_FLAGS)

## Run API with Air live reload (no-auth, enclave-mock). Stubs dist if missing.
dev-go: ensure-dev-certs
	go run github.com/air-verse/air@$(AIR_VERSION) \
		-c .air.toml -- $(WIZARD_DEV_FLAGS)

## Run API + Vite HMR together (goreman). Needs Yarn for Vite only.
dev-mode: ensure-dev-certs
	MAKE='$(MAKE)' go run github.com/mattn/goreman@$(GOREMAN_VERSION) \
		-f Procfile.dev -set-ports=false -rpc-server=false -exit-on-error start

