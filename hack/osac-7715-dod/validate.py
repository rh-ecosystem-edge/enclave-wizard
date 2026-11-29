#!/usr/bin/env python3
"""Validate OSAC-8390 DoD YAML fixtures against Enclave osac config schema.

Usage:
  uvx --from 'jsonschema[format]' --with pyyaml python hack/osac-7715-dod/validate.py \\
    --enclave-dir /path/to/enclave

Merges schemas/definitions.yaml into the plugin schema the same way Enclave
Ansible validation does (combine recursive on definitions).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import yaml
from jsonschema import Draft7Validator


def load_schema(enclave_dir: Path) -> dict:
    schema_path = enclave_dir / "plugins/osac/schemas/config.yaml"
    defs_path = enclave_dir / "schemas/definitions.yaml"
    schema = yaml.safe_load(schema_path.read_text())
    defs = yaml.safe_load(defs_path.read_text())
    if isinstance(defs, dict) and "definitions" in defs:
        schema.setdefault("definitions", {}).update(defs["definitions"])
    return schema


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--enclave-dir",
        type=Path,
        required=True,
        help="Path to Enclave checkout (schema source of truth)",
    )
    parser.add_argument(
        "--fixtures-dir",
        type=Path,
        default=Path(__file__).resolve().parent,
        help="Directory with *.yaml fixtures (default: this directory)",
    )
    args = parser.parse_args()

    enclave_dir = args.enclave_dir.resolve()
    fixtures_dir = args.fixtures_dir.resolve()
    schema = load_schema(enclave_dir)
    validator = Draft7Validator(schema)

    fixtures = sorted(
        p
        for p in fixtures_dir.glob("*.yaml")
        if p.name != "README.yaml"
    )
    if not fixtures:
        print(f"No YAML fixtures under {fixtures_dir}", file=sys.stderr)
        return 2

    failed = 0
    for path in fixtures:
        instance = yaml.safe_load(path.read_text())
        errors = sorted(validator.iter_errors(instance), key=lambda e: list(e.path))
        if errors:
            failed += 1
            print(f"FAIL  {path.name}")
            for err in errors:
                loc = ".".join(str(p) for p in err.path) or "(root)"
                print(f"      {loc}: {err.message}")
        else:
            print(f"PASS  {path.name}")

    print(f"\nenclave_dir={enclave_dir}")
    print(f"schema={enclave_dir / 'plugins/osac/schemas/config.yaml'}")
    print(f"result={'PASS' if failed == 0 else 'FAIL'} ({len(fixtures) - failed}/{len(fixtures)} passed)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
