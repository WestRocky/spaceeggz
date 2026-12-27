/* Engineering Foundations Primer — lesson content, isolated from Store/Dossier. */
(function (globalScope) {
  const MODULES = [
    {
      id: 'p1',
      code: 'P1',
      title: 'Python 3.12+ & pytest Discipline',
      objective: 'Get fluent with a typed Python 3.12+ project and a pytest suite before ROOM-00.',
      deliverable: 'Initialize a project with uv, write typed functions, and build a 10-test pytest suite using pytest.raises and fixtures.',
      drill: 'Deliberately trigger TypeError, ImportError, and assertion mismatches; read multi-frame stack traces bottom-up without an AI shortcut.',
      command: 'uv run pytest -q'
    },
    {
      id: 'p2',
      code: 'P2',
      title: 'Strict Data Contracts (JSON Schema & Pydantic v2)',
      objective: 'Treat JSON payloads as contracts that reject malformed input instead of coercing it.',
      deliverable: 'Define strict Pydantic v2 models (extra="forbid") to parse nested JSON payloads and reject malformed types.',
      drill: 'Feed truncated JSON, wrong primitive types, and unexpected extra keys to dissect ValidationError output and fail closed.',
      command: 'uv run python -c "from pydantic import BaseModel, ConfigDict, ValidationError"'
    },
    {
      id: 'p3',
      code: 'P3',
      title: 'Resilient HTTP & LLM APIs',
      objective: 'Call an HTTP or LLM endpoint with explicit timeouts and bounded retries, and stop when the call cannot succeed.',
      deliverable: 'Write a raw httpx client targeting /v1/chat/completions (or a zero-cost local Python mock server—no paid API key or GPU required) with explicit timeouts and bounded retries.',
      drill: 'Inject 401 Unauthorized, 429 Too Many Requests, 503 Service Unavailable, and socket timeouts; verify the client fails closed without hanging or infinite-looping.',
      command: 'uv run python -c "import httpx; print(httpx.Timeout(5.0))"'
    },
    {
      id: 'p4',
      code: 'P4',
      title: 'CLI Debugging & Forensics',
      objective: 'Debug a command-line tool from its streams, exit code, and debugger rather than from a guess.',
      deliverable: 'Build a minimal CLI script that reads stdin/flags, emits structured JSON logs to stderr, and returns semantic exit codes (0, 1, 2).',
      drill: 'Pipe output through jq, inspect raw headers with curl -v, and step through a broken state transition using python -m pdb.',
      command: 'python -m pdb -c continue validator.py; echo exit:$?'
    },
    {
      id: 'p5',
      code: 'P5',
      title: 'Git & CI Forensics',
      objective: 'Use a branch, a pull request, and a GitHub Actions log to prove a test failure and its fix.',
      deliverable: 'Create a feature branch, open a PR, and wire .github/workflows/ci.yml to run pytest on every push.',
      drill: 'Push a deliberately failing test, diagnose it solely from the raw GitHub Actions log, fix it in a second commit, and verify the check turns green.',
      command: 'git switch -c foundations-ci && git status --short && git log -1 --oneline'
    }
  ];

  const LESSONS = {
    "p1": {
      "mental": [
        {
          "p": "`uv` creates and manages a project-specific virtual environment in `.venv`. Packages installed for this project stay separate from other projects and from your system Python. `uv add --dev pytest` records pytest as a development dependency in `pyproject.toml` and locks exact versions in `uv.lock`. `uv run` executes a command inside that environment, creating or syncing it when needed, so you do not have to activate it manually."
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
          "p": "Install `uv` first, then run these commands in a terminal. Create both files from the reference section in the project root, next to `pyproject.toml`, before running pytest."
        },
        {
          "label": "Terminal",
          "code": "uv init preflight-p1 && cd preflight-p1\nuv add --dev pytest\nuv run pytest -v"
        },
        {
          "p": "`uv init` creates the project (and a Git repository if you are not already in one), `cd` enters it, and `-v` prints one result per test. You should see `2 passed`. To finish the deliverable, add eight more tests covering cases such as negative numbers, zero as the numerator, and fractional results."
        }
      ],
      "reference": [
        {
          "label": "math_ops.py",
          "code": "def divide(a: int, b: int) -> float:\n    if b == 0:\n        raise ValueError(\"b must not be zero\")\n    return a / b"
        },
        {
          "label": "test_math_ops.py",
          "code": "import pytest\nfrom math_ops import divide\n@pytest.fixture\ndef pair() -> tuple[int, int]:\n    return (8, 2)  # fresh input for each test\ndef test_divide(pair: tuple[int, int]) -> None:\n    assert divide(*pair) == 4.0  # happy path\n\ndef test_divide_by_zero() -> None:\n    with pytest.raises(ValueError):\n        divide(8, 0)"
        },
        {
          "ul": [
            "`divide` declares its input and output types. It raises `ValueError` when the divisor is zero.",
            "`@pytest.fixture` turns `pair` into reusable test setup. pytest sees the `pair` parameter on `test_divide` and supplies the fixture's return value automatically.",
            "The first test is the happy path: valid inputs produce the expected result. `divide(*pair)` passes the two tuple items as separate arguments.",
            "`with pytest.raises(ValueError):` passes only if the code inside the block raises `ValueError`. If no error occurs, the test fails."
          ]
        }
      ],
      "fault": [
        {
          "p": "In `test_math_ops.py`, replace the happy-path assertion with this line, which passes a string where an integer is expected:"
        },
        {
          "label": "One-line break in test_math_ops.py",
          "code": "assert divide(\"8\", 2) == 4.0"
        },
        {
          "p": "Run `uv run pytest -v --tb=short`. You should see a failure like this:"
        },
        {
          "label": "Sample pytest output",
          "code": "test_math_ops.py:7: in test_divide\n    assert divide(\"8\", 2) == 4.0\n           ^^^^^^^^^^^^^^\nmath_ops.py:4: in divide\n    return a / b\n           ^^^^^\nE   TypeError: unsupported operand type(s) for /: 'str' and 'int'\nFAILED test_math_ops.py::test_divide - TypeError: unsupported operand type(s)..."
        },
        {
          "p": "The root cause is identified by `TypeError: unsupported operand type(s) for /: 'str' and 'int'`: Python cannot divide a string by an integer. Moving upward, `math_ops.py` line 4 is where the operation failed, and `test_math_ops.py` line 7 is where the wrong value entered. Restore `assert divide(*pair) == 4.0` and rerun the tests."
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
          "label": "Terminal",
          "code": "uv add pydantic\nuv run python contract_demo.py"
        },
        {
          "p": "With the valid input, the script prints `{\"label\":\"safe\",\"confidence\":0.8}`."
        }
      ],
      "reference": [
        {
          "label": "contract_demo.py",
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
        }
      ],
      "fault": [
        {
          "p": "Replace the value of `raw` in `contract_demo.py` with each string below, one at a time, and rerun `uv run python contract_demo.py`. Keep the outer single quotes."
        },
        {
          "label": "1. Truncated JSON",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": 0.8'"
        },
        {
          "label": "ValidationError output",
          "code": "1 validation error for Triage\n  Invalid JSON: EOF while parsing an object at line 1 column 35 [type=json_invalid, input_value='{\"label\": \"safe\", \"confidence\": 0.8', input_type=str]"
        },
        {
          "p": "The closing brace is missing, so parsing fails before any field can be checked. There is no field path; `exc.errors()[0][\"loc\"]` is an empty tuple `()`."
        },
        {
          "label": "2. Wrong primitive type",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": \"high\"}'"
        },
        {
          "label": "ValidationError output",
          "code": "1 validation error for Triage\nconfidence\n  Input should be a valid number [type=float_type, input_value='high', input_type=str]"
        },
        {
          "p": "The field path is `confidence`, or `(\"confidence\",)` in `exc.errors()`. The value is a string, not a number."
        },
        {
          "label": "3. Undeclared key",
          "code": "raw = '{\"label\": \"safe\", \"confidence\": 0.8, \"override\": true}'"
        },
        {
          "label": "ValidationError output",
          "code": "1 validation error for Triage\noverride\n  Extra inputs are not permitted [type=extra_forbidden, input_value=True, input_type=bool]"
        },
        {
          "p": "The field path is `override`, or `(\"override\",)`. Pydantic also prints a documentation link after each error; those links are omitted above. Each bad input exits with status 1 and prints no validated result. Restore the valid input when you are done."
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
          "p": "Continue in the same project. Save the reference function and the entry-point block below together as `http_client_demo.py`."
        },
        {
          "label": "Terminal",
          "code": "uv add httpx\nuv run python http_client_demo.py"
        },
        {
          "p": "The entry point uses an offline mock response and prints `{'confidence': 0.8}`."
        }
      ],
      "reference": [
        {
          "label": "http_client_demo.py",
          "code": "import time\nimport httpx\n\ndef fetch(url: str, transport: httpx.BaseTransport | None = None) -> dict | None:\n    max_retries = 2  # 1 initial request + at most 2 retries\n    with httpx.Client(timeout=3.0, transport=transport) as client:\n        for attempt in range(max_retries + 1):\n            try:\n                r = client.get(url)\n                if r.status_code == 200:\n                    return r.json()\n                if r.status_code not in (429, 503):\n                    return None  # 400, 401, and other failures: stop\n                delay = 2 ** attempt if r.status_code == 429 else 0.5\n            except httpx.TimeoutException:\n                delay = 2 ** attempt\n            if attempt < max_retries:\n                time.sleep(delay)\n    return None  # retries exhausted: fail closed"
        },
        {
          "ul": [
            "`httpx.Client(timeout=3.0)` sets a 3-second limit for each network operation (connecting, reading, writing, and waiting for a connection). The `with` block closes the client afterward.",
            "`max_retries = 2` allows three attempts in total: the initial request plus two retries.",
            "A `429` response waits 1 second, then 2 seconds. A `503` waits 0.5 seconds. Timeouts use the same increasing delay as `429`. The client does not sleep after its final attempt.",
            "Only HTTP 200 returns data. Every other outcome returns `None`, either immediately or after retries run out. The caller must treat `None` as a failure.",
            "`transport=None` uses the real network. Passing a mock transport lets you test without a server."
          ]
        },
        {
          "p": "Append this entry point to run the file directly. To call a real endpoint, call `fetch(url)` without the mock transport."
        },
        {
          "label": "http_client_demo.py — append at the end",
          "code": "if __name__ == \"__main__\":\n    demo = httpx.MockTransport(lambda request: httpx.Response(200, json={\"confidence\": 0.8}))\n    print(fetch(\"http://127.0.0.1:8787/v1/triage\", transport=demo))"
        },
        {
          "p": "This teaching client uses GET. For an LLM endpoint such as `/v1/chat/completions`, change the request to `client.post(url, json=payload, headers=headers)` and load credentials from environment variables. In production, also honor a server's `Retry-After` header up to a fixed maximum, and handle invalid JSON in a 200 response; `r.json()` raises `ValueError` for that case."
        }
      ],
      "fault": [
        {
          "p": "`httpx.MockTransport` passes each request to a Python function instead of sending it over the network. Save this as `test_http_client_demo.py`. It needs no API key, server, or internet connection."
        },
        {
          "label": "test_http_client_demo.py",
          "code": "import httpx\nimport http_client_demo as demo\n\ndef run_case(monkeypatch, outcomes):\n    calls, sleeps = [], []\n    def handler(request):\n        outcome = outcomes[len(calls)]\n        calls.append(request)\n        if outcome == \"timeout\":\n            raise httpx.ReadTimeout(\"simulated timeout\", request=request)\n        return httpx.Response(outcome, json={\"confidence\": 0.8})\n    monkeypatch.setattr(demo.time, \"sleep\", sleeps.append)\n    result = demo.fetch(\"http://mock.test/v1/triage\", httpx.MockTransport(handler))\n    return result, len(calls), sleeps\n\ndef test_429_recovers(monkeypatch):\n    assert run_case(monkeypatch, [429, 200]) == ({\"confidence\": 0.8}, 2, [1])\n\ndef test_503_exhausts(monkeypatch):\n    assert run_case(monkeypatch, [503, 503, 503]) == (None, 3, [0.5, 0.5])\n\ndef test_timeout_exhausts(monkeypatch):\n    assert run_case(monkeypatch, [\"timeout\"] * 3) == (None, 3, [1, 2])\n\ndef test_401_and_400_fail_immediately(monkeypatch):\n    for status in (401, 400):\n        assert run_case(monkeypatch, [status]) == (None, 1, [])"
        },
        {
          "p": "`monkeypatch` temporarily replaces `time.sleep` so the tests record the requested delays without actually waiting, and pytest restores it afterward. Run `uv run pytest -v test_http_client_demo.py`; expect `4 passed`. The 429 test recovers on its second request, while the 503 and timeout tests stop after three requests. The last test confirms that 401 and 400 are never retried."
        },
        {
          "label": "Terminal",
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
          "p": "Use a macOS or Linux terminal (or WSL on Windows), and install `jq` if it is not already available. Start the local mock server from the reference section in a separate terminal first."
        },
        {
          "label": "Terminal",
          "code": "uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo \"exit=$?\"\ncat err.log | jq .\ncurl -v http://127.0.0.1:8787/v1/triage\nuv run python -m pdb cli.py --url http://127.0.0.1:8787/v1/triage"
        },
        {
          "p": "Replace `...` in the general form `uv run python cli.py --url ... 2>err.log; echo \"exit=$?\"` with a real URL, as shown above. `jq .` pretty-prints the JSON logs. `curl -v` shows connection details, request headers, and response headers on stderr, while the response body goes to stdout."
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
          "p": "Save this as `cli.py` beside `http_client_demo.py` from P3. It reuses that module's bounded HTTP client."
        },
        {
          "label": "cli.py",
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
          "p": "To get a local endpoint, save this standard-library server as `mock_triage.py` and run `uv run python mock_triage.py` in another terminal. Leave it running; stop it with Ctrl+C when finished."
        },
        {
          "label": "mock_triage.py",
          "code": "from http.server import BaseHTTPRequestHandler, HTTPServer\n\nclass Handler(BaseHTTPRequestHandler):\n    def do_GET(self):\n        status = 503 if self.path == \"/unavailable\" else 200\n        body = b'{\"confidence\": 5}' if self.path == \"/bad\" else b'{\"confidence\": 0.8}'\n        self.send_response(status)\n        self.send_header(\"Content-Type\", \"application/json\")\n        self.send_header(\"Content-Length\", str(len(body)))\n        self.end_headers()\n        self.wfile.write(body)\n\nHTTPServer((\"127.0.0.1\", 8787), Handler).serve_forever()"
        }
      ],
      "fault": [
        {
          "p": "With the mock server running, call the three endpoints in order. `/v1/triage` returns valid data, `/bad` returns a confidence outside the allowed range, and `/unavailable` returns 503 until the retries run out."
        },
        {
          "label": "Terminal",
          "code": "uv run python cli.py --url http://127.0.0.1:8787/v1/triage 2>err.log; echo \"exit=$?\"\ncat err.log | jq .\nuv run python cli.py --url http://127.0.0.1:8787/bad 2>err.log; echo \"exit=$?\"\ncat err.log | jq .\nuv run python cli.py --url http://127.0.0.1:8787/unavailable 2>err.log; echo \"exit=$?\"\ncat err.log | jq ."
        },
        {
          "label": "Expected output for /bad",
          "code": "exit=1\n{\n  \"event\": \"triage\",\n  \"exit_code\": 1\n}"
        },
        {
          "label": "Expected output for /unavailable",
          "code": "exit=2\n{\n  \"event\": \"triage\",\n  \"exit_code\": 2\n}"
        },
        {
          "p": "The valid request prints `{\"confidence\": 0.8}` and `exit=0`. Both failing requests print nothing to stdout. The `/unavailable` request takes about one second because of the two retry delays. Finally, stop the mock server and repeat the first command: the connection failure also exits with 2. Restart the server and use `uv run python -m pdb cli.py --url http://127.0.0.1:8787/bad` to inspect `data` and `code` while stepping through the failure."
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
          "p": "Use the `preflight-p1` project. Before starting, make sure your working files are committed and the project is connected to a GitHub repository that you own. If you need a new remote, create an empty GitHub repository without adding a README, then connect it using the commands below."
        },
        {
          "label": "One-time setup for a new GitHub repository",
          "code": "git status --short\ngit add -A\ngit commit -m \"chore: save preflight project\"\ngit branch -M main\ngit remote add origin https://github.com/YOUR-USERNAME/preflight-p1.git\ngit push -u origin main"
        },
        {
          "p": "Skip the commit if there is nothing to commit, and skip adding `origin` if `git remote -v` already shows your remote. Commit `pyproject.toml` and `uv.lock`; do not commit `.venv`. Then create a branch. Before committing on that branch, make the failing change described in Guided Fault-Injection below."
        },
        {
          "label": "Terminal",
          "code": "git checkout -b feat/preflight\ngit add -A && git commit -m \"test: add failing case\"\ngit push -u origin feat/preflight"
        },
        {
          "p": "`git checkout -b` creates and switches to a new branch. `git add -A` stages changes, so check `git status` first. `git commit` records a snapshot, and `git push -u origin feat/preflight` uploads the branch and sets its upstream branch for later pushes."
        }
      ],
      "reference": [
        {
          "p": "Create the directory `.github/workflows` and save this file as `.github/workflows/ci.yml`. Include it in your initial commit on `main`, or add it to the feature-branch commit."
        },
        {
          "label": ".github/workflows/ci.yml",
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
          "ol": [
            "On `feat/preflight`, open `test_math_ops.py` and change `assert divide(*pair) == 4.0` to `assert divide(*pair) == 5.0`.",
            "Run `git add -A && git commit -m \"test: add failing case\"`, then `git push -u origin feat/preflight`. On GitHub, open a pull request from `feat/preflight` into `main`.",
            "Open the red check, select the `test` job, and expand the `uv run pytest -v` step. Find the failing assertion and the summary line below.",
            "Restore `assert divide(*pair) == 4.0`, run `uv run pytest -v` locally, and push a second commit with the commands below.",
            "Return to the pull request and confirm that the new commit's CI check is green. The earlier failed run remains in the history as a record of the failure."
          ]
        },
        {
          "label": "Expected GitHub Actions log excerpt",
          "code": "FAILED test_math_ops.py::test_divide - assert 4.0 == 5.0"
        },
        {
          "p": "If your tests live in a `tests/` directory, the same line begins with `FAILED tests/...`, for example `FAILED tests/test_math_ops.py::test_divide`. The path and test name tell you exactly which test to inspect."
        },
        {
          "label": "Fix and push a second commit",
          "code": "uv run pytest -v\ngit add -A && git commit -m \"fix: restore division assertion\"\ngit push"
        }
      ]
    }
  };

  MODULES.forEach((mod) => { mod.lesson = LESSONS[mod.id]; });

  globalScope.AgentBox = globalScope.AgentBox || {};
  globalScope.AgentBox.FoundationsData = { MODULES };
})(window);
