"""Fail closed if a required test is missing, renamed, or skipped."""
import ast
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / "required_tests.json").read_text(encoding="utf-8"))
required = list(manifest["required"])
exact = int(manifest["exact"])
source = (ROOT / manifest["testFile"]).read_text(encoding="utf-8")
tree = ast.parse(source)
found = [node.name for node in tree.body if isinstance(node, ast.FunctionDef) and node.name.startswith("test_")]
missing = [name for name in required if name not in found]
extra_skip = "pytest.mark.skip" in source or "pytest.skip" in source
if missing or len(found) != exact or extra_skip:
    print("required test manifest failed", missing, found, file=sys.stderr)
    raise SystemExit(1)
print(f"required tests intact: {exact}")
