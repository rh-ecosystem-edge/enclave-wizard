#!/usr/bin/env bash
# Render make help from ## / ##@ comments in the given makefiles.
# Usage: help.sh <makefile>...
# Honors NO_COLOR (https://no-color.org/).
set -euo pipefail

if [[ $# -lt 1 ]]; then
	echo "usage: $0 <makefile>..." >&2
	exit 1
fi

cyan=""
bold=""
reset=""
if [[ -z "${NO_COLOR:-}" ]]; then
	cyan=$(printf '\033[36m')
	bold=$(printf '\033[1m')
	reset=$(printf '\033[0m')
fi

awk -v cyan="$cyan" -v bold="$bold" -v reset="$reset" '
	BEGIN { printf "\nUsage:\n  make %s<target>%s\n\n", cyan, reset }
	/^##[^@]/ { desc = substr($0, 3); next }
	/^##@/ { printf "\n%s%s%s\n", bold, substr($0, 5), reset; desc = ""; next }
	/^[a-zA-Z_0-9\/-]+:/ {
		if (desc) {
			target = $1; sub(/:.*/, "", target);
			printf "  %s%-20s%s %s\n", cyan, target, reset, desc;
			desc = "";
		}
	}
' "$@"
