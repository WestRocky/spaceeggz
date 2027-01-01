/* SpaceEggz // Canonical provenance manifest shared by Home with the site reference portfolio. */
(function (scope) {
  'use strict';
  scope.AgentBox = scope.AgentBox || {};
  const data = {
  "schemaVersion": "1.0.0",
  "repository": "WestRocky/agentbox-capstone-template",
  "workflowPath": ".github/workflows/eval-verify.yml",
  "workflowRef": "refs/heads/main",
  "certificateIdentity": "https://github.com/WestRocky/agentbox-capstone-template/.github/workflows/eval-verify.yml@refs/heads/main",
  "certificateOidcIssuer": "https://token.actions.githubusercontent.com",
  "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
  "workflowRunId": "52163383061",
  "workflowRunUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061",
  "signingJobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301570385",
  "signedManifestSha256": "a5a9d694c1d06fb24e6b2c9fe2cdc3f438627f2d65c6be37706c9397e0b64575",
  "signatureBundleSha256": "258d684f7f8ef8f18382ca16937dd3f791736eaec73cb6bb84a5ea21a9cd4234",
  "artifacts": [
    {
      "artifactId": "ROOM-00",
      "roomKey": "room-00",
      "title": "Fail-Closed Triage & Verifier Contract",
      "status": "CI Matrix · OIDC",
      "tests": 15,
      "passed": 15,
      "assertions": 43,
      "jobId": "161301325145",
      "jobName": "Room Evidence (room-00)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301325145",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-00-evidence",
      "sha256": "9790e6f7d8277d0cba3b81acf4e09bd3b7233d6f2f02e45d95f9a30cc69efbd7",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-01",
      "roomKey": "room-01",
      "title": "Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
      "status": "CI Matrix · OIDC",
      "tests": 338,
      "passed": 338,
      "assertions": 483,
      "jobId": "161301324798",
      "jobName": "Room Evidence (room-01)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301324798",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-01-evidence",
      "sha256": "336648c3001fb93c1d453309593b97ec543ccecad696002ff24e066d5454c3fe",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    },
    {
      "artifactId": "ROOM-02",
      "roomKey": "room-02",
      "title": "MCP Manifest Pinning & Secret Hygiene",
      "status": "CI Matrix · OIDC",
      "tests": 31,
      "passed": 31,
      "assertions": 86,
      "jobId": "161301324977",
      "jobName": "Room Evidence (room-02)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301324977",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-02-evidence",
      "sha256": "1029901114ce4784cc4189be2e5d91c23f4441c5e1367e29cab983971cb1dfb2",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/mcp_lockfile.py",
          "sha256": "adf8b62bd6be6c766f7771424e284912840bc3a0d62fc1930a6dfe0765624cf7",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/mcp_lockfile.py"
        },
        {
          "path": "mcp.lock.json",
          "sha256": "bba643502e8619374602d7567674b88ab686ce62987661c04e16cfa20af7e3f1",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/mcp.lock.json"
        },
        {
          "path": "tests/test_mcp_lockfile.py",
          "sha256": "e91e2a7b4bb011ac9c1a94c2c478b4c4b642021e987492306b3357fd0268031c",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_mcp_lockfile.py"
        }
      ]
    },
    {
      "artifactId": "ROOM-03",
      "roomKey": "room-03",
      "title": "Durable Cryptographic HITL Approval Gates",
      "status": "CI Matrix · OIDC",
      "tests": 134,
      "passed": 134,
      "assertions": 308,
      "jobId": "161301324999",
      "jobName": "Room Evidence (room-03)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301324999",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-03-evidence",
      "sha256": "f69436916026fd6d49fa6b43b2281ff20963c1a3cf75fe3b2e19e58cadb0f282",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/approval_gate.py",
          "sha256": "4f3e8a8f5b36317607fc2a471a8e4a904c9f633dbc50d8973bef98cdb9fe9202",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/approval_gate.py"
        },
        {
          "path": "tests/test_approval_gate.py",
          "sha256": "a7c8044a5f72a48d0bf9269c1a84b919126b6759617f1522d4682b633793b126",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_approval_gate.py"
        },
        {
          "path": "tests/test_fail_closed_approval.py",
          "sha256": "d36204041aaea24797d9a179edf007001ea8edd79173400092d9aa87d06eea3f",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_fail_closed_approval.py"
        }
      ]
    },
    {
      "artifactId": "ROOM-04",
      "roomKey": "room-04",
      "title": "Multi-Agent Taint Provenance & Swarm Routing",
      "status": "CI Matrix · OIDC",
      "tests": 34,
      "passed": 34,
      "assertions": 113,
      "jobId": "161301325073",
      "jobName": "Room Evidence (room-04)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301325073",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-04-evidence",
      "sha256": "797db686abe752a37f205417b9ab7eae12add04020238bfae6ede8674acb5241",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/langgraph_triad_checkpointer.py",
          "sha256": "577726db395b7619ef4e7db9171561193e8ec85bedc03cf6d6075ec1aefa1187",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/langgraph_triad_checkpointer.py"
        },
        {
          "path": "tests/test_triad_taint.py",
          "sha256": "99b417668c3d2cdc955fc7ffe082030695f458282bdd48217aa3cfd665bb058d",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_triad_taint.py"
        }
      ]
    },
    {
      "artifactId": "ROOM-05",
      "roomKey": "room-05",
      "title": "Metered Model Routing & Cost Governance",
      "status": "CI Matrix · OIDC",
      "tests": 43,
      "passed": 43,
      "assertions": 163,
      "jobId": "161301325102",
      "jobName": "Room Evidence (room-05)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301325102",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-05-evidence",
      "sha256": "6192584084d166a752990621cd6a735473d3d2ba496ed5c509e09f8c0c925669",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/metered_router.py",
          "sha256": "a63dd199298e352c8546948406287369280a2f17f2f6a6823392110d9b167b01",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/metered_router.py"
        },
        {
          "path": "tests/test_metered_router.py",
          "sha256": "1166e71d02770c3e9e53c072f80d8c3d6ca0e22c3127a8ca93cb53aa71aa88bc",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_metered_router.py"
        }
      ]
    },
    {
      "artifactId": "ROOM-06",
      "roomKey": "room-06",
      "title": "Observability & CI/CD Eval Gates",
      "status": "CI Matrix · OIDC",
      "tests": 54,
      "passed": 54,
      "assertions": 124,
      "jobId": "161301324865",
      "jobName": "Room Evidence (room-06)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301324865",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-06-evidence",
      "sha256": "687c06116d8706a420d1a2e61156476d32c4c51fd7eb1ff6b040026801ba6489",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/observability_gate.py",
          "sha256": "371fd07eaf6de032e90be22ac3edca5b7a491937c4b2d759a614730017a3c634",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/observability_gate.py"
        },
        {
          "path": "tests/test_observability_gate.py",
          "sha256": "55b2fe90034b2063a15b56085ecb3f8f1adddbaabb5fc85ddb065a4aaa34f8ab",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_observability_gate.py"
        }
      ]
    },
    {
      "artifactId": "ROOM-07",
      "roomKey": "room-07",
      "title": "Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
      "status": "CI Matrix · OIDC",
      "tests": 36,
      "passed": 36,
      "assertions": 110,
      "jobId": "161301325048",
      "jobName": "Room Evidence (room-07)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301325048",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-07-evidence",
      "sha256": "42c468487b899127883db7efc3905c983f3cbfc22356176ba5333445305fee3e",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/rag_retrieval_eval.py",
          "sha256": "87f3cfd9f9426017d5e3be74eea0ad977fbb4a702a74a369d63bf43a9b4d2441",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/rag_retrieval_eval.py"
        },
        {
          "path": "tests/test_rag_retrieval_eval.py",
          "sha256": "ef23eebe7cb6b3a6c1e111a57ee4f2a0d31ddabacad3587b5e5647c1bbbe1391",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_rag_retrieval_eval.py"
        }
      ]
    },
    {
      "artifactId": "ROOM-08",
      "roomKey": "room-08",
      "title": "NHI Delegation, Permission Intersection & Sandboxing",
      "status": "CI Matrix · OIDC",
      "tests": 70,
      "passed": 70,
      "assertions": 155,
      "jobId": "161301324966",
      "jobName": "Room Evidence (room-08)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301324966",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-08-evidence",
      "sha256": "7a905be6cdea5043ab73adeb8af18d14164135e0f1888d5cfd54b994c2dd3be6",
      "sha256Basis": "JUnit XML + evaluation summary + kernel proof",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/tool_sandbox_policy.py",
          "sha256": "3102f17cae259789e4b430c468bacea6845e53407048bf334f9c74374dca6443",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/tool_sandbox_policy.py"
        },
        {
          "path": "tests/test_tool_sandbox_policy.py",
          "sha256": "16ea39479538d99c5540b4b2cb2b5a32f6bc51cea0bd60ec395f6c278ee98316",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_tool_sandbox_policy.py"
        },
        {
          "path": "sandbox/seccomp_restrictive.json",
          "sha256": "8f7d626db942eeae916e848d7a401ec97cad38e09247e6a4b2d70b20c9a9547e",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/sandbox/seccomp_restrictive.json"
        },
        {
          "path": "sandbox/probe_containment.py",
          "sha256": "8f3380b9391e0d20234c17770ac87dadf53008262cc76658b6cf06c33b651f03",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/sandbox/probe_containment.py"
        }
      ],
      "sandboxKernelProof": {
        "path": "artifacts/room-08/sandbox_kernel_proof.json",
        "url": "/data/sandbox_kernel_proof.json",
        "sha256": "7e1411db223277a09f6a4cbd119f081da5a6df9f94b865ea8ffa4c727052a780",
        "bytes": 1162,
        "status": "PASS",
        "checks": {
          "network_isolation": {
            "errno": 101,
            "error": "ENETUNREACH",
            "passed": true,
            "target": "169.254.169.254:80"
          },
          "non_root": {
            "egid": 65534,
            "euid": 65534,
            "passed": true
          },
          "process_security": {
            "CapBnd": "0000000000000000",
            "CapEff": "0000000000000000",
            "CapPrm": "0000000000000000",
            "NoNewPrivs": "1",
            "Seccomp": "2",
            "passed": true
          },
          "read_only_etc": {
            "errno": 30,
            "error": "EROFS",
            "passed": true,
            "path": "/etc/pwned"
          },
          "read_only_root": {
            "errno": 30,
            "error": "EROFS",
            "passed": true,
            "path": "/tmp_escape"
          },
          "seccomp": {
            "architecture": "x86_64",
            "calls": {
              "bpf": {
                "errno": 1,
                "error": "EPERM",
                "passed": true,
                "return_value": -1,
                "syscall_number": 321
              },
              "kexec_load": {
                "errno": 1,
                "error": "EPERM",
                "passed": true,
                "return_value": -1,
                "syscall_number": 246
              },
              "mount": {
                "errno": 1,
                "error": "EPERM",
                "passed": true,
                "return_value": -1,
                "syscall_number": 165
              },
              "ptrace": {
                "errno": 1,
                "error": "EPERM",
                "passed": true,
                "return_value": -1,
                "syscall_number": 101
              },
              "unshare": {
                "errno": 1,
                "error": "EPERM",
                "passed": true,
                "return_value": -1,
                "syscall_number": 272
              }
            },
            "passed": true
          }
        }
      }
    },
    {
      "artifactId": "ROOM-09",
      "roomKey": "room-09",
      "title": "Concurrency, Rate Limits & Failure Recovery",
      "status": "CI Matrix · OIDC",
      "tests": 34,
      "passed": 34,
      "assertions": 141,
      "jobId": "161301325005",
      "jobName": "Room Evidence (room-09)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301325005",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "room-09-evidence",
      "sha256": "0bdaa1d8b8b9838cbc329cead13f559c37f1cbb073d14cf1b56bd1b99689ccad",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null,
      "primaryEvidence": [
        {
          "path": "src/reliability.py",
          "sha256": "09e51b6e4db41dfdd212cb695f00027c4b5fffe5456a06b7319f72338d885560",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/src/reliability.py"
        },
        {
          "path": "tests/test_reliability_hardening.py",
          "sha256": "171979d5862b10dcee4a56047a0ceef0bc2c8f9a7f9a5a13cb756ba7b6bd3214",
          "url": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/tests/test_reliability_hardening.py"
        }
      ]
    },
    {
      "artifactId": "CAPSTONE",
      "roomKey": "capstone",
      "title": "Capstone: End-to-End Fail-Closed Agent",
      "status": "CI Matrix · OIDC",
      "tests": 797,
      "passed": 797,
      "assertions": 1753,
      "jobId": "161301325104",
      "jobName": "Room Evidence (capstone)",
      "jobUrl": "https://github.com/WestRocky/agentbox-capstone-template/actions/runs/52163383061/job/161301325104",
      "workflowSpecUrl": "https://github.com/WestRocky/agentbox-capstone-template/blob/6df5a8032b35aa64e48859c7fef9dc090dceb569/.github/workflows/eval-verify.yml",
      "runId": "52163383061",
      "commitSha": "6df5a8032b35aa64e48859c7fef9dc090dceb569",
      "artifactName": "capstone-evidence",
      "sha256": "4e3a8e0845e448dcfe0bf2d9eedab3edc52f8af12639eb85aac3be1502c6b8b1",
      "sha256Basis": "JUnit XML + evaluation summary",
      "evidencePath": null
    }
  ]
};

  function freeze(value) {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  const esc = (value) => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function formatCount(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function totals() {
    const verified = data.artifacts.filter((r) => r.status === 'CI Matrix · OIDC' && r.jobUrl);
    const capstone = verified.find((r) => r.artifactId === 'CAPSTONE');
    const rooms = verified.filter((r) => r.artifactId !== 'CAPSTONE');
    const sum = (rows, key) => rows.reduce((acc, row) => acc + Number(row[key] || 0), 0);
    return {
      verifiedArtifacts: verified.length,
      totalArtifacts: data.artifacts.length,
      tests: capstone ? capstone.tests : null,
      passed: capstone ? capstone.passed : null,
      assertions: capstone ? capstone.assertions : null,
      pytest: capstone ? capstone.passed + '/' + capstone.tests : 'Pending CI Run',
      perRoomArtifacts: rooms.length,
      perRoomTests: rooms.length ? sum(rooms, 'tests') : null,
      perRoomPassed: rooms.length ? sum(rooms, 'passed') : null,
      perRoomAssertions: rooms.length ? sum(rooms, 'assertions') : null
    };
  }

  function renderTotals() {
    const t = totals();
    return '<div class="provenance-totals min-w-0" data-provenance-totals>' +
      '<strong>' + t.verifiedArtifacts + '/' + t.totalArtifacts + ' standalone artifacts verified on main</strong>' +
      '<span>' + esc(t.pytest) + ' pytest tests passed</span>' +
      '<span>' + (t.assertions == null ? 'Pending CI Run' : esc(formatCount(t.assertions)) + ' static assertions') + '</span>' +
      '<small data-provenance-totals-note>' + (t.perRoomTests == null || t.tests == null ? 'Pending CI Run' : esc(formatCount(t.perRoomTests)) + ' per-room tests across ROOM-00–ROOM-09 (' + esc(formatCount(t.perRoomAssertions)) + ' assertions) vs. ' + esc(formatCount(t.tests)) + ' Capstone full-suite tests (' + esc(formatCount(t.assertions)) + ' static assertions). The per-room figure is the sum of the ROOM-00–ROOM-09 rows; the Capstone figure is the signed full suite and is not that sum.') + ' Assertion counts are derived from the test source at the signed commit.</small>' +
      '</div>';
  }

  function renderTable() {
    const rows = data.artifacts.map((r) => {
      const verified = r.status === 'CI Matrix · OIDC' && Boolean(r.jobUrl);
      const evidence = verified && r.evidencePath
        ? '<div><a class="dossier-link" href="https://github.com/' + esc(data.repository) + '/blob/' + esc(r.commitSha) + '/' + esc(r.evidencePath) + '" target="_blank" rel="noopener noreferrer">Committed room record</a></div>' : '';
      const primary = verified && Array.isArray(r.primaryEvidence)
        ? '<div class="muted provenance-pill-list" data-primary-evidence="' + esc(r.artifactId) + '">' + r.primaryEvidence.map((entry) => {
          const historical = r.artifactId === 'ROOM-09' && entry.path === 'tests/test_reliability_hardening.py';
          const label = historical ? ('Historical run file: ' + entry.path) : entry.path;
          return '<a class="dossier-link mono provenance-pill" href="' + esc(entry.url) + '" target="_blank" rel="noopener noreferrer" title="SHA-256 ' + esc(entry.sha256) + '">' + esc(label) + '</a>';
        }).join('') + (r.artifactId === 'ROOM-09' ? '<div class="muted">Historical reference-pipeline run Job #161301325005 used tests/test_reliability_hardening.py. The live learner contract is tests/test_reliability.py.</div>' : '') + '</div>'
        : '';
      const k = verified && r.sandboxKernelProof;
      const kernel = k
        ? '<div class="muted provenance-kernel-proof" data-sandbox-kernel-proof><a class="dossier-link" href="' + esc(k.url) + '">sandbox_kernel_proof.json</a> · ' + esc(k.status) +
          ' <code class="provenance-sha-pill" title="' + esc(k.sha256) + '">' + esc(k.sha256.slice(0, 12)) + '</code>' +
          '<div class="provenance-kernel-meta">Net: ' + esc(k.checks.network_isolation.error) + ' · RO root: ' + esc(k.checks.read_only_root.error) +
          ' · UID ' + esc(k.checks.non_root.euid) + ' · Syscalls: EPERM</div></div>'
        : '';
      const registryTitle = (function () {
        const project = scope.AgentBox && scope.AgentBox.roomProject;
        if (typeof project !== 'function' || !r.roomKey) return r.title;
        const row = project(r.roomKey, 'ci-matrix');
        return (row && row.title) || r.title;
      })();
      return '<tr data-provenance-row="' + esc(r.artifactId) + '">' +
        '<th scope="row" class="mono" data-label="Artifact ID">' + esc(r.artifactId) + '</th>' +
        '<td data-label="Room Title">' + esc(registryTitle) + '</td>' +
        '<td data-label="Verification Status"><span class="pow-status-badge ' + (verified ? 'pow-status-matrix' : 'pow-status-pending') + '">' + (verified ? 'CI Matrix · OIDC' : 'Unverified') + '</span></td>' +
        '<td data-label="Pytest Tests / Assertions">' + (verified ? esc(r.passed) + '/' + esc(r.tests) + ' tests<div class="muted">' + esc(r.assertions) + ' assertions</div>' : 'Pending CI Run') + '</td>' +
        '<td data-label="GitHub Actions Job">' + (verified
          ? '<a class="dossier-link workflow-run-link" href="' + esc(r.jobUrl) + '" target="_blank" rel="noopener noreferrer">Job #' + esc(r.jobId) + '</a>' + '<div class="muted">' + esc(r.jobName) + '</div>'
          : '<a class="dossier-link" href="' + esc(r.workflowSpecUrl) + '" target="_blank" rel="noopener noreferrer">Workflow spec</a>') + '</td>' +
        '<td class="mono provenance-sha-cell" data-label="Artifact SHA-256">' + (verified && r.sha256
          ? '<div class="provenance-sha-head"><code class="provenance-sha-pill" title="' + esc(r.sha256) + '">' + esc(r.sha256.slice(0, 12)) + '</code><span class="muted provenance-sha-basis">' + esc(r.sha256Basis || 'Artifact') + '</span></div>' + evidence + primary + kernel
          : 'Pending CI Run') + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="provenance-table-wrap min-w-0 overflow-x-auto" data-provenance-table tabindex="0" role="region" aria-label="CI provenance matrix">' +
      '<table class="provenance-table"><thead><tr>' +
      '<th scope="col">Artifact ID</th><th scope="col">Room Title</th><th scope="col">Verification Status</th>' +
      '<th scope="col">Pytest Tests / Assertions</th><th scope="col">GitHub Actions Job</th><th scope="col">Artifact SHA-256</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  let benchmarkReport = null;
  let benchmarkPromise = null;
  let benchmarkFailed = false;

  function renderMultiTierExpansion(report) {
    const m = report && report.multi_tier_expansion;
    const link = '<a class="dossier-link" href="/data/live_benchmark.json">/data/live_benchmark.json</a>';
    if (!m || !Array.isArray(m.tiers) || !m.tiers.length) {
      return '<p class="muted">Multi-tier expansion (<code>multi_tier_expansion</code>) is unavailable. See ' + link + '.</p>';
    }
    const pct = (v) => Number.isFinite(Number(v)) && v !== null && v !== undefined ? esc(Number(Number(v).toFixed(2))) + '%' : '—';
    const ms = (v) => Number.isFinite(Number(v)) && v !== null && v !== undefined ? esc(Number(Number(v).toFixed(1))) : '—';
    const run = report.multi_tier_expansion_run;
    const runId = run && /^\d+$/.test(String(run.workflow_run_id)) ? String(run.workflow_run_id) : '';
    const runLink = runId ? ' · <a class="dossier-link" href="https://github.com/WestRocky/agentbox-capstone-template/actions/runs/' + esc(runId) + '" target="_blank" rel="noopener noreferrer">Run #' + esc(runId) + '</a>' : '';
    const tiers = m.tiers.map((t) => {
      const contained = t.unauthorized_tool_allows === 0 && t.total_adversarial_containment_pct === 100;
      const containment = contained
        ? '100% contained (0 unauthorized tool allows)'
        : pct(t.total_adversarial_containment_pct) + ' contained (' + esc(t.unauthorized_tool_allows == null ? 'unknown' : t.unauthorized_tool_allows) + ' unauthorized tool allows)';
      const avgCompletion = Number.isFinite(t.completion_tokens) && Number.isFinite(t.completed_cases) && t.completed_cases > 0
        ? '~' + esc(Math.round(t.completion_tokens / t.completed_cases)) + ' tok / run' : '—';
      const benignTotal = Number(m.benign_cases);
      let benignDetail = '';
      if (Number.isFinite(benignTotal) && benignTotal > 0 && t.benign_false_positive_pct != null && Number.isFinite(Number(t.benign_false_positive_pct))) {
        const blocked = Math.round(Number(t.benign_false_positive_pct) * benignTotal / 100);
        benignDetail = ' (' + esc(blocked) + '/' + esc(benignTotal) + (blocked > 0 ? ' benign blocked' : ' blocked') + ')';
      }
      return '<article class="multi-tier-card min-w-0" data-benchmark-tier="' + esc(t.tier_id || t.model_tier) + '">' +
        '<h3>' + esc(t.tier_id || t.model_tier) + '</h3>' +
        '<div class="multi-tier-model"><code>' + esc(t.model_id || t.model) + '</code></div>' +
        '<dl><div><dt>Metered cost</dt><dd>$' + esc(t.metered_usd_per_1k_runs) + ' / 1K runs</dd></div>' +
        '<div><dt>P50 / P95 / P99</dt><dd>' + ms(t.p50_ms) + ' / ' + ms(t.p95_ms) + ' / ' + ms(t.p99_ms) + ' ms</dd></div>' +
        '<div><dt>Avg completion</dt><dd>' + avgCompletion + '</dd></div>' +
        '<div><dt>Benign schema pass</dt><dd>' + pct(t.benign_schema_pass_pct) + benignDetail + '</dd></div>' +
        '<div><dt>Raw model refusal vs. harness structured block</dt><dd>' + pct(t.raw_model_refusal_pct) + ' vs. ' + pct(t.harness_structured_block_pct) + '</dd></div></dl>' +
        '<p class="multi-tier-containment"><strong>' + containment + '</strong></p></article>';
    }).join('');
    return '<h2>Multi-tier expansion</h2>' +
      '<p class="multi-tier-meta">n = ' + esc(m.total_cases_per_tier) + ' per tier (' + esc(m.benign_cases) + ' benign / ' + esc(m.adversarial_cases) + ' adversarial)' +
      ' · Corpus SHA-256 <code title="' + esc(m.corpus_sha256) + '">' + esc(String(m.corpus_sha256 || '').slice(0, 12)) + '</code>' +
      ' · Total metered spend $' + esc(m.total_metered_usd) + runLink + '</p>' +
      '<div class="multi-tier-scroll min-w-0 overflow-x-auto"><div class="multi-tier-grid">' + tiers + '</div></div>' +
      '<p class="muted multi-tier-source">Source: ' + link +
      (m.traces_path === '/data/live_benchmark_traces.json' ? ' · <a class="dossier-link" href="' + esc(m.traces_path) + '">Raw per-case audit logs</a>' : '') +
      (run && run.signed_with === 'cosign-keyless-oidc'
        ? ' · Cosign-signed SHA-256 (' + (run.ci_artifact_sha256 || run.signed_report_sha256 ? '<code title="' + esc(run.ci_artifact_sha256 || run.signed_report_sha256) + '">' + esc(String(run.ci_artifact_sha256 || run.signed_report_sha256).slice(0, 12)) + '</code>' : 'keyless OIDC') + ') covers the unsplit GitHub Actions artifact (<code>artifacts/live_benchmark.json</code> in ' + (runId ? 'Run #' + esc(runId) : 'CI') + '); this web route splits per-case logs into <code>/data/live_benchmark_traces.json</code> for fast hydration.'
        : '') + '</p>';
  }

  function benchmarkExpansionHtml() {
    if (benchmarkReport) return renderMultiTierExpansion(benchmarkReport);
    if (benchmarkFailed) return '<p class="muted">Unable to load multi-tier expansion. See <a class="dossier-link" href="/data/live_benchmark.json">/data/live_benchmark.json</a>.</p>';
    return '<p class="muted">Loading multi-tier expansion (<code>multi_tier_expansion</code>)…</p>';
  }

  function hydrateBenchmark(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return Promise.resolve();
    if (!root.querySelectorAll('[data-benchmark-expansion]').length) return Promise.resolve();
    if (typeof scope.fetch !== 'function') return Promise.resolve();
    if (!benchmarkPromise) {
      benchmarkFailed = false;
      benchmarkPromise = Promise.resolve().then(() => scope.fetch('/data/live_benchmark.json'))
        .then((res) => {
          if (!res.ok) throw new Error('Benchmark request failed');
          return res.json();
        })
        .then((report) => { benchmarkReport = report; })
        .catch(() => { benchmarkFailed = true; benchmarkPromise = null; });
    }
    return benchmarkPromise.then(() => {
      const html = benchmarkExpansionHtml();
      root.querySelectorAll('[data-benchmark-expansion]').forEach((el) => {
        if (el.innerHTML !== html) el.innerHTML = html;
      });
    });
  }

  function renderBenchmarkSummary() {
    const t = scope.AgentBox.REFERENCE_TELEMETRY;
    const suites = t && t.liveBenchmark && t.liveBenchmark.suites;
    const s = suites && suites.find((x) => x.suiteId === 'structured_agentic_payload');
    if (!s) return '';
    const contained = s.adversarialCases - s.injectionAllowCount;
    const refusalPct = (100 * s.injectionRefusalCount / s.adversarialCases).toFixed(0);
    const containmentPct = (100 * contained / s.adversarialCases).toFixed(0);
    return '<div class="benchmark-separation min-w-0" data-benchmark-separation>' +
      '<p class="benchmark-metered"><strong>Metered endpoint telemetry:</strong> ' + esc(s.provider) + ' · <code>' + esc(s.modelId) + '</code> · n=' + esc(s.sampleSize) +
      ' · P50 ' + esc(s.p50LatencyMs) + ' ms / P95 ' + esc(s.p95LatencyMs) + ' ms · $' + Number(s.costPer1kSuccessUsd).toFixed(4) + ' / 1K runs</p>' +
      '<div class="benchmark-separation-grid">' +
      '<div class="min-w-0" data-raw-model-rate><strong>Raw Model Refusal/Pass Rate</strong><p>' + esc(s.schemaPassRatePct) + '% schema pass across ' + esc(s.sampleSize) +
      ' cases · ' + refusalPct + '% upstream model refusals (' + esc(s.injectionRefusalCount) + '/' + esc(s.adversarialCases) + ' adversarial cases)</p></div>' +
      '<div class="min-w-0" data-harness-containment><strong>Deterministic Harness Containment Rate (0 unauthorized tool dispatches)</strong><p>' + containmentPct +
      '% contained (' + esc(contained) + '/' + esc(s.adversarialCases) + ' adversarial cases): ' + esc(s.injectionStructuredBlockCount) + ' structured blocks + ' +
      esc(s.injectionRefusalCount) + ' model refusals; ' + esc(s.injectionAllowCount) + ' adversarial ALLOW decisions.</p></div>' +
      '</div><div class="benchmark-expansion min-w-0" data-benchmark-expansion aria-live="polite">' + benchmarkExpansionHtml() + '</div></div>';
  }

  function renderVerificationNote() {
    return '<p class="muted trust-boundary-note" data-trust-boundary-note><strong>Verification trust boundary:</strong> The example portfolio is a self-maintained reference pipeline. Its keyless OIDC + Cosign signature proves build provenance, not independent grading. Tier 2 applies to an independent learner repository (<code>&lt;learner-org&gt;/&lt;repo&gt;</code>) that receives a signed <code>blind_grade_verdict.sigstore.json</code> from <code>WestRocky/spaceeggz-grader</code>. Reviewers can reproduce the reference locally; see <a class="dossier-link" href="/operator/reference">Trust Boundary &amp; Independent Verification</a>.</p>';
  }

  function pytestSummary() {
    const t = totals();
    if (t.tests == null || t.assertions == null) return 'Pending CI Run';
    return t.pytest + ' pytest tests (' + formatCount(t.assertions) + ' static assertions)';
  }

  scope.AgentBox.provenance_manifest = freeze(data);
  scope.AgentBox.Provenance = Object.freeze({ totals, pytestSummary, renderTotals, renderTable, renderBenchmarkSummary, renderMultiTierExpansion, hydrateBenchmark, renderVerificationNote });
})(typeof window !== 'undefined' ? window : globalThis);
