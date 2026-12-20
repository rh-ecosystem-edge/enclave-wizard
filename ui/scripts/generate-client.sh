#!/usr/bin/env bash
set -euo pipefail

readonly PROGNAME="$(basename "$0")"
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly UI_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

die() { printf '%s: error: %s\n' "$PROGNAME" "$*" >&2; exit 1; }

OPENAPI_GEN_IMAGE="${OPENAPI_GEN_IMAGE:-quay.io/jkilzi/openapi-generator-cli:7.18.0}"
# Word-split an override the same way the previous Make variable did.
read -r -a OPENAPI_GEN_ARGS <<< "${OPENAPI_GEN_ARGS:-generate --generator-key api-client}"

if command -v podman >/dev/null 2>&1; then
    CONTAINER_RUNTIME="$(command -v podman)"
elif command -v docker >/dev/null 2>&1; then
    CONTAINER_RUNTIME="$(command -v docker)"
else
    die "podman or docker is required to generate the API client"
fi

CONTAINER_RUNTIME_BIN_NAME="$(basename "${CONTAINER_RUNTIME}")"

# Map the host UID/GID into the container so generated files under
# packages/api-client/ stay owned by the invoking user (needed on Linux
# rootless Podman/Docker; harmless on macOS Desktop/machine VirtioFS).
CONTAINER_EXTRA_ARGS=(-u "$(id -u):$(id -g)")
if [[ "${CONTAINER_RUNTIME_BIN_NAME}" == "podman" ]]; then
    CONTAINER_EXTRA_ARGS+=(--userns=keep-id)
fi

cd "${UI_ROOT}"
rm -rf packages/api-client/src packages/api-client/docs

"${CONTAINER_RUNTIME}" run --rm \
    --name openapi-generator \
    -v "${UI_ROOT}:/opt/app-root/src/workspace:z" \
    "${CONTAINER_EXTRA_ARGS[@]}" \
    "${OPENAPI_GEN_IMAGE}" \
    "${OPENAPI_GEN_ARGS[@]}"
