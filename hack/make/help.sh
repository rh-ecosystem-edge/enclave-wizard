#!/usr/bin/env bash
# Render make help from ## / ##@ comments in the given makefiles.
# Usage: help.sh <makefile>...
# Honors NO_COLOR (https://no-color.org/).
set -euo pipefail

if [[ $# -lt 1 ]]; then
	echo "usage: $0 <makefile>..." >&2
	exit 1
fi

c=""
b=""
r=""
if [[ -z "${NO_COLOR:-}" ]]; then
	c=$(printf '\033[36m')
	b=$(printf '\033[1m')
	r=$(printf '\033[0m')
fi

awk -v c="$c" -v b="$b" -v r="$r" '
	BEGIN { printf "\nUsage:\n  make %s<target>%s\n", c, r }
	/^##[^@]/ { desc = substr($0, 3); next }
	/^##@/ { printf "\n%s%s%s\n", b, substr($0, 5), r; desc = ""; next }
	/^[a-zA-Z_0-9\/-]+:/ {
		if (desc) {
			target = $1; sub(/:.*/, "", target);
			printf "  %s%-20s%s %s\n", c, target, r, desc;
			desc = "";
		}
	}
' "$@"
