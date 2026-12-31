/* Engineering Foundations Primer — lesson content, isolated from Store/Dossier. */
(function (globalScope) {
  const MODULES = [
    {
      "id": "p1",
      "code": "P1",
      "title": "Python 3.12+ & pytest Discipline",
      "objective": "Get fluent with a typed Python 3.12+ project and a pytest suite after Beginner and before Builder. This also prepares you for ROOM-00.",
      "deliverable": "Initialize a project with uv, write typed functions, and build a 10-test pytest suite using pytest.raises and fixtures.",
      "drill": "Deliberately trigger TypeError, ImportError, and assertion mismatches; read multi-frame stack traces bottom-up without an AI shortcut.",
      "command": "uv run pytest -q"
    },
    {
      "id": "p2",
      "code": "P2",
      "title": "Strict Data Contracts (JSON Schema & Pydantic v2)",
      "objective": "Treat JSON payloads as contracts that reject malformed input instead of coercing it.",
      "deliverable": "Define strict Pydantic v2 models (extra=\"forbid\") to parse nested JSON payloads and reject malformed types.",
      "drill": "Feed truncated JSON, wrong primitive types, and unexpected extra keys to dissect ValidationError output and fail closed.",
      "command": "uv run python -c \"from pydantic import BaseModel, ConfigDict, ValidationError\""
    },
    {
      "id": "p3",
      "code": "P3",
      "title": "Resilient HTTP & LLM APIs",
      "objective": "Call an HTTP or LLM endpoint with explicit timeouts and bounded retries, and stop when the call cannot succeed.",
      "deliverable": "Write a raw httpx client targeting /v1/chat/completions (or a zero-cost local Python mock server—no paid API key or GPU required) with explicit timeouts and bounded retries.",
      "drill": "Inject 401 Unauthorized, 429 Too Many Requests, 503 Service Unavailable, and socket timeouts; verify the client fails closed without hanging or infinite-looping.",
      "command": "uv run python -c \"import httpx; print(httpx.Timeout(5.0))\""
    },
    {
      "id": "p4",
      "code": "P4",
      "title": "CLI Debugging & Forensics",
      "objective": "Debug a command-line tool from its streams, exit code, and debugger rather than from a guess.",
      "deliverable": "Build a minimal CLI script that reads stdin/flags, emits structured JSON logs to stderr, and returns semantic exit codes (0, 1, 2).",
      "drill": "Pipe output through jq, inspect raw headers with curl -v, and step through a broken state transition using python -m pdb.",
      "command": "uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo \"exit=$?\"",
      "sectionOrder": [
        "mental",
        "reference",
        "commands",
        "fault"
      ],
      "commandNote": "Run with `mock_triage.py` active in another terminal (expect `exit=0`); if stopped, expect `exit=2`."
    },
    {
      "id": "p5",
      "code": "P5",
      "title": "Git & CI Forensics",
      "objective": "Use a branch, a pull request, and a GitHub Actions log to prove a test failure and its fix.",
      "deliverable": "Create a feature branch, open a PR, and wire .github/workflows/ci.yml to run pytest on every push.",
      "drill": "Push a deliberately failing test, diagnose it solely from the raw GitHub Actions log, fix it in a second commit, and verify the check turns green.",
      "command": "git status --short && git log -1 --oneline",
      "sectionOrder": [
        "mental",
        "reference",
        "commands",
        "fault"
      ],
      "commandNote": "This read-only check shows your working tree and latest commit. It is safe to run more than once."
    }
  ];

  const LESSONS = {
    "p1": {
      "mental": [
        {
          "p": "`uv` creates and manages a project-specific virtual environment in `.venv`. Packages installed for this project stay separate from other projects and from your system Python. `uv add pytest pydantic httpx` records pytest, pydantic, and httpx in `pyproject.toml` and locks exact versions in `uv.lock`. `uv run` executes a command inside that environment, creating or syncing it when needed, so you do not have to activate it manually."
        },
        {
          "p": "Type annotations are contracts between the caller and the function. In `divide(a: int, b: int) -> float`, the caller promises to pass integers and the function promises to return a float. Python does not enforce these annotations automatically at runtime; editors, type checkers, and tests help you find violations. Use explicit checks, such as rejecting a zero divisor, when the program itself must refuse bad input."
        },
        {
          "p": "Read a Python traceback from the bottom up. The last line names the exception type and its message: what went wrong. Then move upward through the frames, which show the chain of calls. Stop at the first frame in your own code to see where your program reached the error, and keep moving upward if an earlier caller passed in the bad value. pytest shows the same chain, marking error lines with `E`."
        }
      ],
      "commands": [
        {
          "p": "Finish the setup walkthrough above first: open a terminal, install uv, install Python 3.12, and create `preflight-p1`. If you already created `preflight-p1`, open that existing directory with `cd` instead of initializing another project. Create both files from the reference section in the project root, next to `pyproject.toml`, before running pytest."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 1: Initialize project & install pytest",
          "code": "uv init preflight-p1\ncd preflight-p1\nuv add pytest pydantic httpx"
        },
        {
          "p": "`uv init` creates the project (and a Git repository if you are not already in one), and `cd` enters it."
        }
      ],
      "reference": [
        {
          "p": "For each file, either save the `FILE` contents in an editor or use its optional heredoc command. Choose only one method per file."
        },
        {
          "kind": "FILE",
          "file": "math_ops.py",
          "label": "FILE — math_ops.py — save in project root, do NOT paste into terminal",
          "code": "def divide(a: int, b: int) -> float:\n    if b == 0:\n        raise ValueError(\"b must not be zero\")\n    return a / b"
        },
        {
          "kind": "FILE",
          "file": "test_math_ops.py",
          "label": "FILE — test_math_ops.py — save in project root, do NOT paste into terminal",
          "code": "import pytest\nfrom math_ops import divide\n@pytest.fixture\ndef pair() -> tuple[int, int]:\n    return (8, 2)  # fresh input for each test\ndef test_divide(pair: tuple[int, int]) -> None:\n    assert divide(*pair) == 4.0  # happy path\n\ndef test_divide_by_zero() -> None:\n    with pytest.raises(ValueError):\n        divide(8, 0)\n\ndef test_divide_negative() -> None:\n    assert divide(-8, 2) == -4.0\n\ndef test_divide_both_negative() -> None:\n    assert divide(-8, -2) == 4.0\n\ndef test_divide_zero_numerator() -> None:\n    assert divide(0, 5) == 0.0\n\ndef test_divide_fraction() -> None:\n    assert divide(1, 2) == 0.5\n\ndef test_divide_identity() -> None:\n    assert divide(7, 1) == 7.0\n\ndef test_divide_returns_float() -> None:\n    assert isinstance(divide(8, 2), float)\n\ndef test_divide_negative_divisor() -> None:\n    assert divide(8, -2) == -4.0\n\ndef test_divide_zero_divisor_message() -> None:\n    with pytest.raises(ValueError, match=\"b must not be zero\"):\n        divide(1, 0)"
        },
        {
          "ul": [
            "`divide` declares its input and output types. It raises `ValueError` when the divisor is zero.",
            "`@pytest.fixture` turns `pair` into reusable test setup. pytest sees the `pair` parameter on `test_divide` and supplies the fixture's return value automatically.",
            "The first test is the happy path: valid inputs produce the expected result. `divide(*pair)` passes the two tuple items as separate arguments.",
            "`with pytest.raises(ValueError):` passes only if the code inside the block raises `ValueError`. If no error occurs, the test fails."
          ]
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 2: Run tests",
          "code": "uv run pytest -v"
        },
        {
          "p": "`-v` prints one result per test. You should see `10 passed`. The file above is the complete 10-test suite: happy path, zero divisor, negative numbers, zero numerator, a fractional result, identity, float return type, and a matched error message."
        }
      ],
      "fault": [
        {
          "p": "In `test_math_ops.py`, replace line 7 (the happy-path assertion) with this line, which passes a string where an integer is expected. Keep the four spaces of indentation."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — replace line 7 in test_math_ops.py (do NOT paste into terminal)",
          "code": "    assert divide(\"8\", 2) == 4.0"
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Run the test with a short traceback",
          "code": "uv run pytest -v --tb=short"
        },
        {
          "p": "You should see a failure like this:"
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — Sample pytest output — read only, do NOT paste into terminal",
          "code": "test_math_ops.py:7: in test_divide\n    assert divide(\"8\", 2) == 4.0\n           ^^^^^^^^^^^^^^\nmath_ops.py:4: in divide\n    return a / b\n           ^^^^^\nE   TypeError: unsupported operand type(s) for /: 'str' and 'int'\nFAILED test_math_ops.py::test_divide - TypeError: unsupported operand type(s)..."
        },
        {
          "p": "The root cause is identified by `TypeError: unsupported operand type(s) for /: 'str' and 'int'`: Python cannot divide a string by an integer. Moving upward, `math_ops.py` line 4 is where the operation failed, and `test_math_ops.py` line 7 is where the wrong value entered. Restore `assert divide(*pair) == 4.0` and rerun the tests."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — restore line 7 in test_math_ops.py (do NOT paste into terminal)",
          "code": "    assert divide(*pair) == 4.0  # happy path"
        },
        {
          "p": "Try a second fault by changing `from math_ops import divide` to `from math_opz import divide`. pytest stops during collection with `ModuleNotFoundError: No module named 'math_opz'`. Fix the import, then change the expected result to `5.0` to see an `AssertionError`, and restore that too."
        }
      ]
    },
    "p2": {
      "mental": [
        {
          "p": "Pydantic v2 ignores undeclared keys by default (`extra=\"ignore\"`). This gives forward compatibility: if another service adds a field, an older consumer can still parse the fields it knows. The cost is that the unknown field disappears silently, including a misspelled field or an unexpected instruction from an LLM."
        },
        {
          "p": "An agent harness acts on untrusted input from models and external services, so it should fail closed: reject the whole payload and take no action unless every part matches the contract. `model_config = ConfigDict(extra=\"forbid\")` turns every undeclared key into a validation error."
        },
        {
          "p": "`model_validate_json()` parses raw JSON and validates the result in one step. Both broken JSON syntax and valid JSON with invalid fields raise `ValidationError`, so one `except` block handles both. The model also defines a JSON Schema: call `Triage.model_json_schema()` to export it. Here, `strict=True` additionally prevents Pydantic from converting values such as the string `\"0.8\"` into a number."
        }
      ],
      "commands": [
        {
          "p": "Continue in your `preflight-p1` project. Add Pydantic, save the reference code as `contract_demo.py`, and run it."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 1: Install Pydantic",
          "code": "uv add pytest pydantic httpx"
        }
      ],
      "reference": [
        {
          "kind": "FILE",
          "file": "contract_demo.py",
          "label": "FILE — contract_demo.py — save in project root, do NOT paste into terminal",
          "code": "from pydantic import BaseModel, ConfigDict, Field, ValidationError\n\nclass Triage(BaseModel):\n    model_config = ConfigDict(extra=\"forbid\", strict=True)\n    label: str\n    confidence: float = Field(ge=0.0, le=1.0)\n\nraw = '{\"label\": \"safe\", \"confidence\": 0.8}'\ntry:\n    result = Triage.model_validate_json(raw)\nexcept ValidationError as exc:\n    raise SystemExit(f\"REJECTED\\n{exc}\")\nprint(result.model_dump_json())"
        },
        {
          "ul": [
            "`Triage` inherits from `BaseModel`; `label` and `confidence` are required fields.",
            "`Field(ge=0.0, le=1.0)` means the confidence must be greater than or equal to 0 and less than or equal to 1. Both endpoints are allowed.",
            "The `try` block validates the raw JSON. On success, only the validated model is printed.",
            "`except ValidationError as exc:` captures the error. `raise SystemExit(...)` prints the rejection to stderr and exits with a failure status, so invalid data never reaches later steps."
          ]
        },
        {
          "p": "To extend this to nested data, define a second `BaseModel` with the same strict configuration and use it as a field type, for example `triage: Triage`. Nested errors include the full path, such as `triage.confidence`."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 2: Run contract check",
          "code": "uv run python contract_demo.py"
        },
        {
          "p": "With the valid input, the script prints `{\"label\":\"safe\",\"confidence\":0.8}`."
        }
      ],
      "fault": [
        {
          "p": "Replace the entire `raw = ...` line in `contract_demo.py` with each line below, one at a time. Keep the outer single quotes."
        },
        {
          "p": "1. Truncated JSON."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — replace raw in contract_demo.py (do NOT paste into terminal)",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": 0.8'"
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Run contract check with this input",
          "code": "uv run python contract_demo.py"
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — ValidationError output — read only, do NOT paste into terminal",
          "code": "1 validation error for Triage\n  Invalid JSON: EOF while parsing an object at line 1 column 35 [type=json_invalid, input_value='{\"label\": \"safe\", \"confidence\": 0.8', input_type=str]"
        },
        {
          "p": "The closing brace is missing, so parsing fails before any field can be checked. There is no field path; `exc.errors()[0][\"loc\"]` is an empty tuple `()`."
        },
        {
          "p": "2. Wrong primitive type."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — replace raw in contract_demo.py (do NOT paste into terminal)",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": \"high\"}'"
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Run contract check with this input",
          "code": "uv run python contract_demo.py"
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — ValidationError output — read only, do NOT paste into terminal",
          "code": "1 validation error for Triage\nconfidence\n  Input should be a valid number [type=float_type, input_value='high', input_type=str]"
        },
        {
          "p": "The field path is `confidence`, or `(\"confidence\",)` in `exc.errors()`. The value is a string, not a number."
        },
        {
          "p": "3. Undeclared key."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — replace raw in contract_demo.py (do NOT paste into terminal)",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": 0.8, \"override\": true}'"
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Run contract check with this input",
          "code": "uv run python contract_demo.py"
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — ValidationError output — read only, do NOT paste into terminal",
          "code": "1 validation error for Triage\noverride\n  Extra inputs are not permitted [type=extra_forbidden, input_value=True, input_type=bool]"
        },
        {
          "p": "The field path is `override`, or `(\"override\",)`. Pydantic also prints a documentation link after each error; those links are omitted above. Each bad input exits with status 1 and prints no validated result. Restore the valid input when you are done."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — restore raw in contract_demo.py (do NOT paste into terminal)",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": 0.8}'"
        }
      ]
    },
    "p3": {
      "mental": [
        {
          "p": "A timeout limits how long your program waits for a network operation. Without a timeout, a stalled server can leave the request waiting indefinitely. Each waiting request holds a connection and memory; new requests queue behind it, and services that depend on it start waiting too. That is a cascading hang. httpx uses a 5-second default timeout, but setting `timeout=3.0` makes your limit explicit. Never disable it with `timeout=None` in an agent harness."
        },
        {
          "p": "Retries help only when a failure is temporary. Retrying forever adds load to a service that is already struggling and prevents your caller from finishing. Use a small retry limit and wait between attempts (backoff)."
        },
        {
          "ul": [
            "`429 Too Many Requests`: the server is rate-limiting you. Wait longer after each attempt before retrying.",
            "`503 Service Unavailable`: the server is temporarily unable to respond. Retry a limited number of times.",
            "`401 Unauthorized`: authentication is missing or invalid. Repeating the same request will not fix the credentials, so stop immediately.",
            "`400 Bad Request`: the request itself is invalid. Fix the request instead of resending it."
          ]
        }
      ],
      "commands": [
        {
          "p": "Continue in the same project. Install httpx, then save the complete reference file below as `http_client_demo.py`."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 1: Install httpx",
          "code": "uv add pytest pydantic httpx"
        }
      ],
      "reference": [
        {
          "kind": "FILE",
          "file": "http_client_demo.py",
          "label": "FILE — http_client_demo.py — save in project root, do NOT paste into terminal",
          "code": "import time\nimport httpx\n\ndef fetch(url: str, transport: httpx.BaseTransport | None = None) -> dict | None:\n    max_retries = 2  # 1 initial request + at most 2 retries\n    with httpx.Client(timeout=3.0, transport=transport) as client:\n        for attempt in range(max_retries + 1):\n            try:\n                r = client.get(url)\n                if r.status_code == 200:\n                    return r.json()\n                if r.status_code not in (429, 503):\n                    return None  # 400, 401, and other failures: stop\n                delay = 2 ** attempt if r.status_code == 429 else 0.5\n            except httpx.TimeoutException:\n                delay = 2 ** attempt\n            if attempt < max_retries:\n                time.sleep(delay)\n    return None  # retries exhausted: fail closed\n\nif __name__ == \"__main__\":\n    demo = httpx.MockTransport(lambda request: httpx.Response(200, json={\"confidence\": 0.8}))\n    print(fetch(\"http://127.0.0.1:8787/v1/triage\", transport=demo))"
        },
        {
          "ul": [
            "`httpx.Client(timeout=3.0)` sets a 3-second limit for each network operation (connecting, reading, writing, and waiting for a connection). The `with` block closes the client afterward.",
            "`max_retries = 2` allows three attempts in total: the initial request plus two retries.",
            "A `429` response waits 1 second, then 2 seconds. A `503` waits 0.5 seconds. Timeouts use the same increasing delay as `429`. The client does not sleep after its final attempt.",
            "Only HTTP 200 returns data. Every other outcome returns `None`, either immediately or after retries run out. The caller must treat `None` as a failure.",
            "`transport=None` uses the real network. Passing a mock transport lets you test without a server.",
            "The `if __name__ == \"__main__\":` entry point runs only when you execute this file directly. To call a real endpoint, call `fetch(url)` without the mock transport."
          ]
        },
        {
          "p": "This teaching client uses GET. For an LLM endpoint such as `/v1/chat/completions`, change the request to `client.post(url, json=payload, headers=headers)` and load credentials from environment variables. In production, also honor a server's `Retry-After` header up to a fixed maximum, and handle invalid JSON in a 200 response; `r.json()` raises `ValueError` for that case."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 2: Run offline mock demo",
          "code": "uv run python http_client_demo.py"
        },
        {
          "p": "The entry point uses an offline mock response and prints `{'confidence': 0.8}`."
        }
      ],
      "fault": [
        {
          "p": "`httpx.MockTransport` passes each request to a Python function instead of sending it over the network. Save this as `test_http_client_demo.py`. It needs no API key, server, or internet connection."
        },
        {
          "kind": "FILE",
          "file": "test_http_client_demo.py",
          "label": "FILE — test_http_client_demo.py — save in project root, do NOT paste into terminal",
          "code": "import httpx\nimport http_client_demo as demo\n\ndef run_case(monkeypatch, outcomes):\n    calls, sleeps = [], []\n    def handler(request):\n        outcome = outcomes[len(calls)]\n        calls.append(request)\n        if outcome == \"timeout\":\n            raise httpx.ReadTimeout(\"simulated timeout\", request=request)\n        return httpx.Response(outcome, json={\"confidence\": 0.8})\n    monkeypatch.setattr(demo.time, \"sleep\", sleeps.append)\n    result = demo.fetch(\"http://mock.test/v1/triage\", httpx.MockTransport(handler))\n    return result, len(calls), sleeps\n\ndef test_429_recovers(monkeypatch):\n    assert run_case(monkeypatch, [429, 200]) == ({\"confidence\": 0.8}, 2, [1])\n\ndef test_503_exhausts(monkeypatch):\n    assert run_case(monkeypatch, [503, 503, 503]) == (None, 3, [0.5, 0.5])\n\ndef test_timeout_exhausts(monkeypatch):\n    assert run_case(monkeypatch, [\"timeout\"] * 3) == (None, 3, [1, 2])\n\ndef test_401_and_400_fail_immediately(monkeypatch):\n    for status in (401, 400):\n        assert run_case(monkeypatch, [status]) == (None, 1, [])"
        },
        {
          "p": "`monkeypatch` temporarily replaces `time.sleep` so the tests record the requested delays without actually waiting, and pytest restores it afterward. Run `uv run pytest -v test_http_client_demo.py`; expect `4 passed`. The 429 test recovers on its second request, while the 503 and timeout tests stop after three requests. The last test confirms that 401 and 400 are never retried."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Run offline HTTP fault tests",
          "code": "uv run pytest -v test_http_client_demo.py"
        }
      ]
    },
    "p4": {
      "mental": [
        {
          "p": "A command-line program has two output streams. Write machine-readable data, such as the final JSON result, to `stdout`, so another program can read it through a pipe. Write diagnostic logs to `stderr` as structured JSON: one object per line with consistent fields such as `event` and `exit_code`. Keeping them separate means logs do not corrupt the data. Do not put secrets in either stream."
        },
        {
          "p": "When the process ends, its exit code tells the shell what happened. In this lesson, `0` means success, `1` means a data or contract failure, and `2` means a transport failure or exhausted retries. The shell stores the most recent exit code in `$?`; check it immediately, because the next command replaces it."
        },
        {
          "p": "`2>err.log` redirects stderr into a file, replacing that file's previous contents. `>` would redirect stdout. A pipe, `|`, sends stdout to the next command."
        }
      ],
      "commands": [
        {
          "kind": "SHELL",
          "label": "SHELL — Terminal 1: Start local mock server (leave running)",
          "code": "uv run python mock_triage.py"
        },
        {
          "p": "Leave Terminal 1 running. Open Terminal 2 in the same project directory. Stop the server with Ctrl+C in Terminal 1 only when you are finished."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Terminal 2: Inspect streams, exit code, and headers",
          "code": "uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo \"exit=$?\"\ncat err.log | jq .\ncurl -v http://127.0.0.1:8787/v1/triage"
        },
        {
          "p": "`jq .` pretty-prints the JSON logs. `curl -v` shows connection details, request headers, and response headers on stderr, while the response body goes to stdout."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Optional interactive debugger session (standalone)",
          "code": "uv run python -m pdb cli.py --url http://127.0.0.1:8787/v1/triage"
        },
        {
          "p": "`pdb` pauses before executing the script. Type these commands at the `(Pdb)` prompt:"
        },
        {
          "ul": [
            "`n` — next: run the current line and stop at the next line in the same function, without stepping into called functions.",
            "`s` — step: execute the current line and step into a called function.",
            "`p var` — print the value of a variable; replace `var` with a real name, such as `p args.url` or `p code`.",
            "`c` — continue: resume normal execution until the next breakpoint or the end of the program."
          ]
        }
      ],
      "reference": [
        {
          "p": "Use a macOS or Linux terminal (or WSL on Windows), and install `jq` if it is not already available. Continue in the same project and save both files below."
        },
        {
          "p": "Save this as `cli.py` beside `http_client_demo.py` from P3. It reuses that module's bounded HTTP client."
        },
        {
          "kind": "FILE",
          "file": "cli.py",
          "label": "FILE — cli.py — save in project root, do NOT paste into terminal",
          "code": "import argparse, json, sys, httpx\nfrom http_client_demo import fetch\nparser = argparse.ArgumentParser()\nparser.add_argument(\"--url\", required=True)\nargs = parser.parse_args()\ntry:\n    data = fetch(args.url)\n    valid = isinstance(data, dict) and type(data.get(\"confidence\")) in (int, float) and 0 <= data[\"confidence\"] <= 1\n    code = 2 if data is None else (0 if valid else 1)\nexcept (ValueError, httpx.HTTPError) as exc:\n    code = 1 if isinstance(exc, ValueError) else 2\nprint(json.dumps({\"event\": \"triage\", \"exit_code\": code}), file=sys.stderr)\nif code == 0: print(json.dumps(data))\nraise SystemExit(code)"
        },
        {
          "ul": [
            "`argparse` defines a required `--url` flag. If you omit it, argparse prints a usage error and exits with 2; read stderr to distinguish that usage error from a transport failure.",
            "Invalid JSON raises `ValueError`, which maps to exit code 1, as does a response that violates the confidence contract. `None` from P3 means the HTTP request failed, which maps to exit code 2. Connection errors are also mapped to 2.",
            "`json.dumps(...)` converts the diagnostic object into a JSON string, and `print(..., file=sys.stderr)` writes that string followed by a newline. `json.dump(object, sys.stderr)` writes directly to a stream; `json.dumps` itself does not take a `file` argument.",
            "`raise SystemExit(code)` ends the process with the chosen exit code."
          ]
        },
        {
          "p": "To get a local endpoint, save this standard-library server as `mock_triage.py`."
        },
        {
          "kind": "FILE",
          "file": "mock_triage.py",
          "label": "FILE — mock_triage.py — save in project root, do NOT paste into terminal",
          "code": "from http.server import BaseHTTPRequestHandler, HTTPServer\n\nclass Handler(BaseHTTPRequestHandler):\n    def do_GET(self):\n        status = 503 if self.path == \"/unavailable\" else 200\n        body = b'{\"confidence\": 5}' if self.path == \"/bad\" else b'{\"confidence\": 0.8}'\n        self.send_response(status)\n        self.send_header(\"Content-Type\", \"application/json\")\n        self.send_header(\"Content-Length\", str(len(body)))\n        self.end_headers()\n        self.wfile.write(body)\n\nHTTPServer((\"127.0.0.1\", 8787), Handler).serve_forever()"
        }
      ],
      "fault": [
        {
          "p": "With the mock server running, call the three endpoints in order from Terminal 2. Run one block at a time and read its exit code before moving on. `/v1/triage` returns valid data, `/bad` returns a confidence outside the allowed range, and `/unavailable` returns 503 until the retries run out."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Check /v1/triage (expect exit=0)",
          "code": "uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo \"exit=$?\"\ncat err.log | jq ."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Check /bad (expect exit=1)",
          "code": "uv run python cli.py --url http://127.0.0.1:8787/bad 2>err.log; echo \"exit=$?\"\ncat err.log | jq ."
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — Expected output for /bad — read only, do NOT paste into terminal",
          "code": "exit=1\n{\n  \"event\": \"triage\",\n  \"exit_code\": 1\n}"
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Check /unavailable (expect exit=2)",
          "code": "uv run python cli.py --url http://127.0.0.1:8787/unavailable 2>err.log; echo \"exit=$?\"\ncat err.log | jq ."
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — Expected output for /unavailable — read only, do NOT paste into terminal",
          "code": "exit=2\n{\n  \"event\": \"triage\",\n  \"exit_code\": 2\n}"
        },
        {
          "p": "The valid request prints `{\"confidence\": 0.8}` and `exit=0`. Both failing requests print nothing to stdout. The `/unavailable` request takes about one second because of the two retry delays. Restart the mock server if you stop it, and leave it running for the self-check below."
        }
      ]
    },
    "p5": {
      "mental": [
        {
          "p": "Continuous integration (CI) runs your checks automatically on a fresh, temporary machine called a runner. GitHub Actions starts with only the files committed to your repository, installs the declared dependencies, runs the workflow, and discards the runner afterward. This catches \"works on my machine\" drift: a package you installed manually, an environment variable missing from the project, or a file you forgot to commit."
        },
        {
          "p": "When a GitHub Actions check is red, open the failed check from the pull request or the repository's Actions tab. Open the failed job, then the first failed step. Read that step's raw log from top to bottom to find the earliest error. If installation failed, fix the dependency problem first; if pytest failed, find the `FAILED tests/...` summary line and read the assertion or traceback above it. Later errors are often consequences of the first one."
        }
      ],
      "commands": [
        {
          "p": "The following two setup steps are for a new GitHub repository. If this project is already committed and connected to a GitHub repository you own, skip ahead to creating the feature branch."
        },
        {
          "p": "Before running `git add -A`, verify that `.venv` and `err.log` (created in P4) are ignored in `.gitignore`. Commit `pyproject.toml` and `uv.lock`; do not commit `.venv` or `err.log`.",
          "warning": true
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — add these lines to .gitignore if they are missing (do NOT paste into terminal)",
          "code": ".venv/\nerr.log"
        },
        {
          "p": "If your project is not yet a Git repository, run `git init -b main` first."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Check ignored files",
          "code": "git check-ignore -v .venv err.log"
        },
        {
          "p": "The check should print the matching ignore rule for each path. If it does not, fix `.gitignore` before continuing. Run the initial commit only once; skip it if these files are already committed."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 1: Local initial commit",
          "code": "git status --short\ngit add -A\ngit commit -m \"chore: save preflight project\"\ngit branch -M main"
        },
        {
          "p": "Create an empty GitHub repository named `preflight-p1` without adding a README. If `git remote -v` already shows `origin`, do not add it again; skip this step or use the correction command below."
        },
        {
          "p": "Replace `YOUR-USERNAME` with your GitHub username before executing. If you accidentally ran it unedited, fix it with `git remote set-url origin https://github.com/<YOUR-USERNAME>/preflight-p1.git`.",
          "warning": true
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 2: Connect GitHub remote (edit YOUR-USERNAME before running)",
          "code": "git remote add origin https://github.com/YOUR-USERNAME/preflight-p1.git && git push -u origin main"
        },
        {
          "p": "Check the initial run on GitHub and confirm that CI is green. Then create a feature branch."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Step 3: Create feature branch",
          "code": "git checkout -b feat/preflight"
        },
        {
          "p": "`git checkout -b` creates and switches to a new branch. `git add -A` stages changes, so check `git status` first. `git commit` records a snapshot, and `git push -u origin feat/preflight` uploads the branch and sets its upstream branch for later pushes. Continue to Guided Fault-Injection below to make the first change on this branch."
        }
      ],
      "reference": [
        {
          "p": "Use the `preflight-p1` project. Make sure you restored the passing tests from the earlier modules. Create the directory `.github/workflows` and save this file as `.github/workflows/ci.yml` before making your initial commit on `main`."
        },
        {
          "kind": "FILE",
          "file": ".github/workflows/ci.yml",
          "label": "FILE — save at .github/workflows/ci.yml, do NOT paste into terminal",
          "code": "name: CI\non: [push, pull_request]\npermissions:\n  contents: read\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0\n      - uses: astral-sh/setup-uv@d4b2f3b6ecc6e67c4457f6d3e41ec42d3d0fcb86 # v5.4.2\n        with:\n          python-version: \"3.12\"\n      - run: uv sync --frozen\n      - run: uv run pytest -v"
        },
        {
          "ul": [
            "`on: [push, pull_request]` runs the workflow whenever you push and whenever a pull request is opened or updated.",
            "`permissions: contents: read` gives the workflow's token read-only access to repository contents.",
            "`actions/checkout` downloads the committed code. `astral-sh/setup-uv` installs uv and selects Python 3.12.",
            "Both actions are pinned to full 40-character commit SHAs, matching the starter template. A tag can be moved; a commit SHA identifies immutable code. The comments record the corresponding release versions.",
            "`uv sync --frozen` installs the versions recorded in `uv.lock` without updating the lockfile. `uv run pytest -v` runs the tests; a nonzero exit code makes the job fail."
          ]
        }
      ],
      "fault": [
        {
          "p": "1. On `feat/preflight`, open `test_math_ops.py` and replace line 7 with the following line. Save the file."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — replace line 7 in test_math_ops.py (do NOT paste into terminal)",
          "code": "    assert divide(*pair) == 5.0"
        },
        {
          "p": "2. After saving that edit, commit and push the failing test."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Commit and push the failing test",
          "code": "git add -A && git commit -m \"test: add failing case\" && git push -u origin feat/preflight"
        },
        {
          "p": "3. On GitHub, open a pull request from `feat/preflight` into `main`. Open the red check, select the `test` job, and expand the `uv run pytest -v` step. Find the failing assertion and the summary line below."
        },
        {
          "kind": "OUTPUT",
          "label": "OUTPUT — Expected GitHub Actions log excerpt — read only, do NOT paste into terminal",
          "code": "FAILED test_math_ops.py::test_divide - assert 4.0 == 5.0"
        },
        {
          "p": "If your tests live in a `tests/` directory, the same line begins with `FAILED tests/...`, for example `FAILED tests/test_math_ops.py::test_divide`. The path and test name tell you exactly which test to inspect."
        },
        {
          "p": "4. Restore the original assertion in `test_math_ops.py` and save the file."
        },
        {
          "kind": "FILE EDIT",
          "label": "FILE EDIT — restore line 7 in test_math_ops.py (do NOT paste into terminal)",
          "code": "    assert divide(*pair) == 4.0  # happy path"
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Verify the fix locally",
          "code": "uv run pytest -v"
        },
        {
          "p": "5. Only after the local tests pass, commit and push the fix as a second commit."
        },
        {
          "kind": "SHELL",
          "label": "SHELL — Commit and push the fix",
          "code": "git add -A && git commit -m \"fix: restore division assertion\" && git push"
        },
        {
          "p": "6. Return to the pull request and confirm that the new commit's CI check is green. The earlier failed run remains in the history as a record of the failure."
        }
      ]
    }
  };

  const SETUP = [
    {
      "p": "This walkthrough is for a true beginner. Beginner lessons need only a browser. Foundations is the first time you type commands on your own computer. It is ungraded preparation and does not unlock rooms."
    },
    {
      "p": "A terminal is a text window where you type a command and press Enter. You do not paste file contents into the terminal unless a step is labeled SHELL."
    },
    {
      "ul": [
        "macOS: press Command+Space, type Terminal, and press Enter. The app is Terminal.",
        "Windows: press the Windows key, type PowerShell, and open Windows PowerShell. Use PowerShell for every Windows command on this page.",
        "Linux: open the Terminal app from the applications menu, or press Ctrl+Alt+T on many desktops."
      ]
    },
    {
      "p": "After the terminal opens, type this command and press Enter. It prints the folder you are in."
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Confirm the terminal is ready",
      "code": "pwd"
    },
    {
      "p": "On Windows PowerShell, `pwd` also works and prints the current folder. You should see a path such as `/Users/you` or `C:\\Users\\you`."
    },
    {
      "p": "Install `uv` with the official standalone installer from the uv documentation. On macOS or Linux, run:"
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Install uv on macOS or Linux",
      "code": "curl -LsSf https://astral.sh/uv/install.sh | sh"
    },
    {
      "p": "On Windows PowerShell, run the official Windows installer. The `-ExecutionPolicy ByPass` flag is part of that documented command and applies only to this one process:"
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Install uv on Windows PowerShell",
      "code": "powershell -ExecutionPolicy ByPass -c \"irm https://astral.sh/uv/install.ps1 | iex\""
    },
    {
      "p": "Close the terminal, open a new one, and confirm that `uv` is on PATH:"
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Confirm uv installed",
      "code": "uv --version"
    },
    {
      "kind": "OUTPUT",
      "label": "OUTPUT — Sample uv version — read only, do NOT paste into terminal",
      "code": "uv 0.14.0 (x86_64-unknown-linux-gnu)"
    },
    {
      "p": "The sample above is one real `uv --version` line. Your version string can differ. Any `uv` version that prints is enough to continue. Next, let uv install Python 3.12. You do not need a separate python.org installer."
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Install Python 3.12 with uv",
      "code": "uv python install 3.12"
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Confirm Python 3.12",
      "code": "uv run --python 3.12 python --version"
    },
    {
      "kind": "OUTPUT",
      "label": "OUTPUT — Sample Python version — read only, do NOT paste into terminal",
      "code": "Python 3.12.16"
    },
    {
      "p": "The sample above is one real `uv run --python 3.12 python --version` line. The patch number after `3.12.` can differ. The line must start with `Python 3.12`."
    },
    {
      "p": "Create the practice project, enter it, and install the packages used in P1 through P3:"
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Create the project and install pytest, Pydantic, and httpx",
      "code": "uv init preflight-p1\ncd preflight-p1\nuv add pytest pydantic httpx"
    },
    {
      "p": "After those commands, the project folder looks like this. Current `uv init` creates a `src/preflight_p1` package, Git metadata, and a README. Put the lesson files from P1 through P5 in the project root, next to `pyproject.toml`, not inside `src/`."
    },
    {
      "kind": "OUTPUT",
      "label": "OUTPUT — File tree after project setup — read only, do NOT paste into terminal",
      "code": "preflight-p1/\n├── .git/\n├── .gitignore\n├── .python-version\n├── .venv/\n├── pyproject.toml\n├── README.md\n├── src/\n│   └── preflight_p1/\n│       └── __init__.py\n└── uv.lock"
    },
    {
      "p": "Install Git before P5 if `git --version` fails. GitHub documents Git setup at https://docs.github.com/en/get-started/git-basics/set-up-git. On Debian or Ubuntu you can run `sudo apt install git`. On macOS, `xcode-select --install` installs Git. On Windows, install Git from https://git-scm.com/download/win and then reopen PowerShell."
    },
    {
      "kind": "SHELL",
      "label": "SHELL — Confirm Git and set your commit identity",
      "code": "git --version\ngit config --global user.name \"Your Name\"\ngit config --global user.email \"YOUR-EMAIL\""
    },
    {
      "p": "Replace `Your Name` and `YOUR-EMAIL` with the name and email you want on commits. Git stores that identity in every commit."
    }
  ];

  const TROUBLESHOOTING = [
    {
      "p": "`uv: command not found` or `'uv' is not recognized`: the installer finished, but this terminal cannot see uv yet. Close the terminal, open a new one, and run `uv --version` again. On macOS or Linux, uv is usually installed in `$HOME/.local/bin`. On Windows it is usually `%USERPROFILE%\\.local\\bin`. If a new terminal still cannot find uv, add that folder to PATH, then open another new terminal."
    },
    {
      "p": "Wrong Python version: if `uv run python --version` does not start with `Python 3.12`, run `uv python install 3.12` again, then from the project folder run `uv python pin 3.12` and `uv run python --version`. Do not mix a system Python 3.11 or older with this walkthrough."
    },
    {
      "p": "Windows execution policy: if PowerShell says running scripts is disabled, use the official installer command above, which already includes `-ExecutionPolicy ByPass` for that one process. Do not leave a machine-wide Unrestricted policy in place. After uv is installed, reopen PowerShell and run `uv --version`."
    },
    {
      "p": "`git: command not found`: install Git, reopen the terminal, and run `git --version`. `Author identity unknown` means `git config --global user.name` and `user.email` are not set yet."
    }
  ];

  const WALKTHROUGH = {
    "p1": {
      "tree": "preflight-p1/\n├── math_ops.py\n├── pyproject.toml\n├── test_math_ops.py\n└── uv.lock",
      "sampleOutput": "collected 10 items\n\ntest_math_ops.py::test_divide PASSED\ntest_math_ops.py::test_divide_by_zero PASSED\ntest_math_ops.py::test_divide_negative PASSED\ntest_math_ops.py::test_divide_both_negative PASSED\ntest_math_ops.py::test_divide_zero_numerator PASSED\ntest_math_ops.py::test_divide_fraction PASSED\ntest_math_ops.py::test_divide_identity PASSED\ntest_math_ops.py::test_divide_returns_float PASSED\ntest_math_ops.py::test_divide_negative_divisor PASSED\ntest_math_ops.py::test_divide_zero_divisor_message PASSED\n\n10 passed"
    },
    "p2": {
      "tree": "preflight-p1/\n├── contract_demo.py\n├── math_ops.py\n├── pyproject.toml\n├── test_math_ops.py\n└── uv.lock",
      "sampleOutput": "{\"label\":\"safe\",\"confidence\":0.8}"
    },
    "p3": {
      "tree": "preflight-p1/\n├── contract_demo.py\n├── http_client_demo.py\n├── math_ops.py\n├── pyproject.toml\n├── test_http_client_demo.py\n├── test_math_ops.py\n└── uv.lock",
      "sampleOutput": "{'confidence': 0.8}"
    },
    "p4": {
      "tree": "preflight-p1/\n├── cli.py\n├── contract_demo.py\n├── http_client_demo.py\n├── math_ops.py\n├── mock_triage.py\n├── pyproject.toml\n├── test_http_client_demo.py\n├── test_math_ops.py\n└── uv.lock",
      "sampleOutput": "{\"confidence\": 0.8}\nexit=0"
    },
    "p5": {
      "tree": "preflight-p1/\n├── .github/\n│   └── workflows/\n│       └── ci.yml\n├── cli.py\n├── contract_demo.py\n├── http_client_demo.py\n├── math_ops.py\n├── mock_triage.py\n├── pyproject.toml\n├── test_http_client_demo.py\n├── test_math_ops.py\n└── uv.lock",
      "sampleOutput": "The GitHub Actions run for workflow CI finishes with a green check after `uv run pytest -v`."
    }
  };

  MODULES.forEach((mod) => { mod.lesson = LESSONS[mod.id]; });

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.FoundationsData = { MODULES, SETUP, TROUBLESHOOTING, WALKTHROUGH };
})(window);
