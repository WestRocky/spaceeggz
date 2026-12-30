#!/usr/bin/env python3
"""Remove client-side verdict maps from copyable public lab files."""
from pathlib import Path
import re

ROOT = Path("public/js")
FILES = list(ROOT.glob("room0*Lab.js"))

EXPECTED_JSON = re.compile(r',?\\+"expected\\+":\s*\\+"[^"\\]+\\+"')
EXPECTED_CASE = re.compile(
    r"\n\s*expected = case\[['\"]expected['\"]\]\n"
)
STATUS_NE = re.compile(
    r"\n\s*if (?:status|decision|result\[.status.\]) != (?:expected|EXPECTED\[[^\]]+\]|case\[['\"]expected['\"]\]):[\s\S]*?(?=\n\s*(?:if |outcomes\.|continue|return|elif |else:|for |print|canonical|digest))",
)

for path in FILES:
    text = path.read_text()
    text = EXPECTED_JSON.sub("", text)
    text = text.replace("        expected = case['expected']\\n", "")
    text = text.replace('        expected = case["expected"]\\n', "")
    text = text.replace("        expected = case['expected']\n", "")
    text = re.sub(
        r"\n\s*if status != expected:\n\s*failures\.append\([^\n]+\)\n",
        "\n",
        text,
    )
    text = re.sub(
        r"\n\s*if decision != EXPECTED\[eid\]:\n\s*failures\.append\([^\n]+\)\n",
        "\n",
        text,
    )
    text = re.sub(
        r"\n\s*if result\[.status.\] != case\[.expected.\]:\n\s*failures\.append\(\n(?:\s*f.[^\n]+\n){1,3}\s*\)\n",
        "\n",
        text,
    )
    path.write_text(text)
    print("stripped", path)
