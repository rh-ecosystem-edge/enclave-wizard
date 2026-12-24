#!/usr/bin/env bash
set -euo pipefail


readonly PROGNAME="$(basename "$0")"
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PACKAGE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

fatal() { printf '%s: error: %s\n' "$PROGNAME" "$*" >&2; exit 1; }

OPENAPI_GEN_IMAGE="${OPENAPI_GEN_IMAGE:-quay.io/jkilzi/openapi-generator-cli:7.18.0}"
# Word-split an override the same way the previous Make variable did.
read -r -a OPENAPI_GEN_ARGS <<< "${OPENAPI_GEN_ARGS:-generate --generator-key api-client}"

if command -v podman >/dev/null 2>&1; then
    CONTAINER_RUNTIME="$(command -v podman)"
elif command -v docker >/dev/null 2>&1; then
    CONTAINER_RUNTIME="$(command -v docker)"
else
    fatal "podman or docker is required to generate the API client"
fi

CONTAINER_EXTRA_ARGS=(-u "$(id -u):$(id -g)")
if [[ "${CONTAINER_RUNTIME}" =~ "podman" ]]; then
    CONTAINER_EXTRA_ARGS+=(--userns=keep-id)
fi

cd "${PACKAGE_ROOT}"
rm -rf ./src ./docs

"${CONTAINER_RUNTIME}" run --rm \
    --name openapi-generator \
    -v "${PACKAGE_ROOT}:/opt/app-root/src/workspace:z" \
    "${CONTAINER_EXTRA_ARGS[@]}" \
    "${OPENAPI_GEN_IMAGE}" \
    "${OPENAPI_GEN_ARGS[@]}"
