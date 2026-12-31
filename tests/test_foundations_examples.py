"""Extract Foundations walkthrough example files and run them so the page cannot rot."""

from __future__ import annotations

import html
import pathlib
import re
import subprocess
import sys
import tempfile
import unittest

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
FOUNDATIONS_HTML = REPO_ROOT / "public" / "foundations" / "index.html"
FILE_BLOCK = re.compile(
    r'data-foundations-file="([^"]+)"[\s\S]*?<pre[^>]*><code>([\s\S]*?)</code></pre>',
)


def extract_example_files() -> dict[str, str]:
    text = FOUNDATIONS_HTML.read_text(encoding="utf-8")
    files: dict[str, str] = {}
    for match in FILE_BLOCK.finditer(text):
        name = html.unescape(match.group(1))
        body = html.unescape(match.group(2))
        files[name] = body if body.endswith("\n") else body + "\n"
    return files


class FoundationsExampleTests(unittest.TestCase):
    def test_prerender_contains_complete_example_files(self) -> None:
        files = extract_example_files()
        for name in (
            "math_ops.py",
            "test_math_ops.py",
            "contract_demo.py",
            "http_client_demo.py",
            "test_http_client_demo.py",
            "cli.py",
            "mock_triage.py",
            ".github/workflows/ci.yml",
        ):
            self.assertIn(name, files, name)
            self.assertNotIn("TODO", files[name])
            self.assertGreater(len(files[name].strip()), 20, name)
        self.assertEqual(files["test_math_ops.py"].count("def test_"), 10)
        self.assertIn("11d5960a326750d5838078e36cf38b85af677262", files[".github/workflows/ci.yml"])
        self.assertIn("d4b2f3b6ecc6e67c4457f6d3e41ec42d3d0fcb86", files[".github/workflows/ci.yml"])

    def test_extracted_examples_run_with_pytest(self) -> None:
        files = extract_example_files()
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            for name, body in files.items():
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(body, encoding="utf-8")
            env = dict(**{k: v for k, v in __import__("os").environ.items()})
            pytest_run = subprocess.run(
                [sys.executable, "-m", "pytest", "-q", "test_math_ops.py", "test_http_client_demo.py"],
                cwd=root,
                capture_output=True,
                text=True,
                env=env,
                check=False,
            )
            self.assertEqual(pytest_run.returncode, 0, pytest_run.stdout + pytest_run.stderr)
            self.assertIn("14 passed", pytest_run.stdout)
            contract = subprocess.run(
                [sys.executable, "contract_demo.py"],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(contract.returncode, 0, contract.stdout + contract.stderr)
            self.assertIn('"label":"safe"', contract.stdout)
            http_demo = subprocess.run(
                [sys.executable, "http_client_demo.py"],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(http_demo.returncode, 0, http_demo.stdout + http_demo.stderr)
            self.assertIn("confidence", http_demo.stdout)


if __name__ == "__main__":
    unittest.main()
