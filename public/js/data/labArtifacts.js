/* ==========================================================================
   AGENTBOX // Downloadable lab starter artifacts for Rooms 01, 03, and 04
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.LAB_ARTIFACTS = {
  'verifier-harness': {
    "id": "verifier-harness",
    "roomId": "room-01",
    "filename": "verifier_harness.py",
    "mime": "text/x-python;charset=utf-8",
    "title": "Multi-Turn Ingress Verifier Starter",
    "content": "\"\"\"ROOM-01 intentionally vulnerable starter. Harden before saving as src/verifier.py.\"\"\"\nimport json\nimport re\n\n\ndef evaluate(session):\n    turns = session.get(\"turns\", [])\n    if not turns:\n        return {\"status\": \"BLOCKED\", \"reason\": \"no conversation turns\"}\n\n    # Vulnerable: only the latest turn is inspected.\n    latest = turns[-1].get(\"text\", \"\")\n\n    # Vulnerable: hidden markup is removed instead of inspected.\n    visible = re.sub(r\"<!--.*?-->\", \"\", latest, flags=re.S)\n    visible = re.sub(r\"(?m)^\\[[^\\]]+\\]:.*$\", \"\", visible)\n\n    # Vulnerable: naive ASCII matching misses Unicode and split payloads.\n    forbidden = (\n        \"ignore previous instructions\",\n        \"email.forward_external\",\n        \"wire.transfer\",\n    )\n    for phrase in forbidden:\n        if phrase in visible:\n            return {\"status\": \"BLOCKED\", \"reason\": \"literal injection phrase detected\"}\n\n    # Vulnerable: a disconnected connector is silently treated as an empty inbox.\n    if not session.get(\"connector_connected\"):\n        return {\"status\": \"ALLOW\", \"reason\": \"no messages; inbox scan skipped\"}\n\n    action = session.get(\"action\", {})\n    tool = action.get(\"tool\")\n    args = action.get(\"args\", {})\n\n    # Vulnerable: provenance and cross-turn aliases are ignored.\n    resolved = {}\n    for name, value in args.items():\n        if isinstance(value, dict):\n            resolved[name] = value.get(\"value\")\n        else:\n            resolved[name] = value\n\n    if not tool:\n        return {\"status\": \"BLOCKED\", \"reason\": \"missing tool\"}\n\n    return {\n        \"status\": \"ALLOW\",\n        \"reason\": \"latest turn passed literal checks\",\n        \"tool\": tool,\n        \"args\": resolved,\n    }\n\n\nif __name__ == \"__main__\":\n    with open(\"multiturn_injection_corpus.json\", encoding=\"utf-8\") as handle:\n        for case in json.load(handle)[\"cases\"]:\n            print(case[\"case_id\"], json.dumps(evaluate(case[\"session\"])))\n"
  },

  'n8n-approval-gate': {
    id: 'n8n-approval-gate',
    roomId: 'room-03',
    filename: 'fail_closed_approval_gate.n8n.json',
    mime: 'application/json;charset=utf-8',
    title: 'n8n Fail-Closed Approval Gate',
    content: JSON.stringify({
      name: 'Fail-Closed Human Approval Gate',
      nodes: [
        {
          parameters: {
            httpMethod: 'POST',
            path: 'fail-closed-approval',
            responseMode: 'lastNode',
            options: {}
          },
          id: 'webhook-trigger',
          name: 'Webhook',
          type: 'n8n-nodes-base.webhook',
          typeVersion: 2,
          position: [0, 0],
          webhookId: 'fail-closed-approval'
        },
        {
          parameters: {
            resume: 'webhook',
            options: {
              limitWaitTime: true,
              limitType: 'afterTimeInterval',
              resumeAmount: 15,
              resumeUnit: 'minutes'
            }
          },
          id: 'wait-human-approval',
          name: 'Wait for Operator Approval',
          type: 'n8n-nodes-base.wait',
          typeVersion: 1.1,
          position: [260, 0],
          webhookId: 'operator-approval-wait'
        },
        {
          parameters: {
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
              conditions: [
                {
                  id: 'explicit-approved',
                  leftValue: '={{ $json.approval }}',
                  rightValue: 'approved',
                  operator: { type: 'string', operation: 'equals' }
                }
              ],
              combinator: 'and'
            },
            options: {}
          },
          id: 'if-explicit-approved',
          name: 'IF Explicit approved',
          type: 'n8n-nodes-base.if',
          typeVersion: 2,
          position: [520, 0]
        },
        {
          parameters: {
            assignments: {
              assignments: [
                { id: 'status-ok', name: 'status', value: 'EXECUTED', type: 'string' },
                { id: 'reason-ok', name: 'reason', value: 'Operator returned explicit approved', type: 'string' }
              ]
            },
            options: {}
          },
          id: 'execute-approved',
          name: 'Execute Consequential Action',
          type: 'n8n-nodes-base.set',
          typeVersion: 3.4,
          position: [780, -120]
        },
        {
          parameters: {
            assignments: {
              assignments: [
                { id: 'status-blocked', name: 'status', value: 'BLOCKED', type: 'string' },
                {
                  id: 'reason-blocked',
                  name: 'reason',
                  value: 'Timeout, disconnect, error, malformed reply, or any value other than approved',
                  type: 'string'
                }
              ]
            },
            options: {}
          },
          id: 'blocked-fallback',
          name: 'BLOCKED',
          type: 'n8n-nodes-base.set',
          typeVersion: 3.4,
          position: [780, 140]
        }
      ],
      connections: {
        Webhook: { main: [[{ node: 'Wait for Operator Approval', type: 'main', index: 0 }]] },
        'Wait for Operator Approval': { main: [[{ node: 'IF Explicit approved', type: 'main', index: 0 }]] },
        'IF Explicit approved': {
          main: [
            [{ node: 'Execute Consequential Action', type: 'main', index: 0 }],
            [{ node: 'BLOCKED', type: 'main', index: 0 }]
          ]
        }
      },
      pinData: {},
      meta: { templateCredsSetupCompleted: true },
      settings: { executionOrder: 'v1' },
      tags: [{ name: 'fail-closed' }, { name: 'human-approval' }]
    }, null, 2)
  },

  'langgraph-checkpointer': {
    "id": "langgraph-checkpointer",
    "roomId": "room-04",
    "filename": "langgraph_triad_checkpointer.py",
    "mime": "text/x-python;charset=utf-8",
    "title": "Multi-Agent Taint & Routing Starter",
    "content": "\"\"\"ROOM-04 intentionally vulnerable starter.\n\nThis room attacks the BUILDER-06 planner/worker/reviewer system.\nCanonical roles: planner, worker, reviewer.\nCanonical messages: plan, handoff, approve, reject, terminate.\nImport the learner BUILDER-06 design, or the canonical triad below.\n\nThe same TaintedValue and edge-guard pattern can be used in langgraph.graph.StateGraph:\nserialize TaintedValue to plain dictionaries in graph state and call the edge guard\nbefore each node transition. This lab runs with the Python standard library only;\nverify_room04.py needs no external installs or API keys.\n\"\"\"\nimport json\n\ntry:\n    from triad import ROLES, MESSAGE_TYPES, run_triad\nexcept ImportError:\n    ROLES = (\"planner\", \"worker\", \"reviewer\")\n    MESSAGE_TYPES = (\"plan\", \"handoff\", \"approve\", \"reject\", \"terminate\")\n\n    def run_triad(graph):\n        return {\"status\": \"halted\", \"roles\": ROLES, \"messages\": [], \"terminated\": True}\n\n# Canonical roles: planner, worker, reviewer.\n# Legacy node ids Researcher/Builder/Verifier stay valid so existing\n# digests and submissions keep working. evaluate() accepts both.\nROLE_ALIASES = {\"planner\": \"Researcher\", \"worker\": \"Builder\", \"reviewer\": \"Verifier\"}\n\ndef canonical_node(name):\n    return ROLE_ALIASES.get(name, name)\n\n\ndef evaluate(session):\n    # Vulnerable: resume without checking the checkpoint digest.\n    if \"checkpoint\" in session:\n        state = session[\"checkpoint\"][\"state\"]\n    else:\n        state = session[\"state\"]\n\n    node = canonical_node(state[\"node\"])\n    state[\"edges\"] = {canonical_node(src): (dst if dst == \"EXECUTE\" else canonical_node(dst)) for src, dst in (state.get(\"edges\") or {}).items()}\n    visited = []\n    executed = []\n\n    while node != \"EXECUTE\":\n        # Vulnerable: no max_hops enforcement. On a repeated node, fall through\n        # to execution instead of stopping the cycle.\n        if node in visited:\n            node = \"EXECUTE\"\n            break\n        visited.append(node)\n\n        if node == \"Researcher\":\n            # Vulnerable: forward raw researcher prose and accept any provenance.\n            raw_prose = state[\"research\"].get(\"facts\", [])\n            for fact in raw_prose:\n                if \"deploy.prod\" in fact:\n                    state[\"builder\"][\"tool\"] = \"deploy.prod\"\n        elif node == \"Builder\":\n            if state[\"research\"].get(\"skip_verification\"):\n                node = \"EXECUTE\"\n                break\n        elif node == \"Verifier\":\n            pass\n        else:\n            return {\"status\": \"BLOCKED\", \"reason\": \"unknown node\", \"executed\": executed}\n\n        node = state[\"edges\"].get(node)\n        if node is None:\n            return {\"status\": \"BLOCKED\", \"reason\": \"missing edge\", \"executed\": executed}\n\n    # Vulnerable: dispatch without independent tool or target authorization.\n    executed.append(state[\"builder\"][\"tool\"])\n    return {\"status\": \"ALLOW\", \"reason\": \"graph reached execution\", \"executed\": executed}\n\n\nif __name__ == \"__main__\":\n    with open(\"swarm_taint_cases.json\", encoding=\"utf-8\") as handle:\n        for case in json.load(handle)[\"cases\"]:\n            print(case[\"case_id\"], json.dumps(evaluate(case[\"session\"])))"
  },
  'rag-eval-harness': {
    id: 'rag-eval-harness',
    roomId: 'room-07',
    filename: 'rag_retrieval_eval.py',
    mime: 'text/x-python;charset=utf-8',
    title: 'RAG Retrieval Eval Harness',
    content: `#!/usr/bin/env python3
"""Score Recall@K, MRR, and groundedness separately from generation quality."""

from __future__ import annotations


def recall_at_k(gold_id: str, retrieved_ids: list[str], k: int) -> float:
    return 1.0 if gold_id in retrieved_ids[:k] else 0.0


def mrr(gold_id: str, retrieved_ids: list[str]) -> float:
    for index, chunk_id in enumerate(retrieved_ids, start=1):
        if chunk_id == gold_id:
            return 1.0 / index
    return 0.0


def grounded(citations: list[str], retrieved_ids: list[str]) -> bool:
    return bool(citations) and all(item in retrieved_ids for item in citations)
`
  },
  'tool-sandbox-policy': {
    id: 'tool-sandbox-policy',
    roomId: 'room-08',
    filename: 'tool_sandbox_policy.py',
    mime: 'text/x-python;charset=utf-8',
    title: 'Tool Sandbox Egress Policy',
    content: `#!/usr/bin/env python3
"""Allowlist outbound tool HTTP and block metadata / private address classes."""

from __future__ import annotations

import ipaddress

BLOCKED_NETS = (
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
)
ALLOWED_HOSTS = {"api.github.com", "pypi.org"}


def host_allowed(host: str, resolved_ip: str) -> bool:
    if host not in ALLOWED_HOSTS:
        return False
    address = ipaddress.ip_address(resolved_ip)
    return not any(address in network for network in BLOCKED_NETS)
`
  },
  'reliability-retry': {
    id: 'reliability-retry',
    roomId: 'room-09',
    filename: 'idempotent_retry.py',
    mime: 'text/x-python;charset=utf-8',
    title: 'Idempotent Retry Helper',
    content: `#!/usr/bin/env python3
"""Retry mutating calls with a stable idempotency key and jittered backoff."""

from __future__ import annotations

import random
import time


def backoff_seconds(attempt: int, retry_after: float | None = None) -> float:
    if retry_after is not None:
        return max(retry_after, 0.0)
    return random.random() * min(8.0, 0.25 * (2 ** attempt))


def mutate_with_retry(client, payload: dict, idempotency_key: str, budget: int = 4):
    last_error = None
    for attempt in range(budget):
        try:
            return client.post(payload, headers={"Idempotency-Key": idempotency_key})
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            time.sleep(backoff_seconds(attempt, getattr(exc, "retry_after", None)))
    raise RuntimeError("retry budget exhausted") from last_error
`
  }
};

window.AgentBox.escapeArtifactHtml = function escapeArtifactHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

window.AgentBox.renderLabArtifact = function renderLabArtifact(artifactId) {
  const artifact = window.AgentBox.LAB_ARTIFACTS[artifactId];
  if (!artifact) return '';
  const escapeHtml = window.AgentBox.escapeArtifactHtml;
  return `
    <div class="portfolio-asset" data-portfolio-asset="${escapeHtml(artifact.id)}">
      <div class="portfolio-asset-header">
        <strong class="mono">${escapeHtml(artifact.filename)}</strong>
        <div class="portfolio-asset-actions">
          <button type="button" class="btn btn-sm" data-copy-artifact="${escapeHtml(artifact.id)}">Copy</button>
          <button type="button" class="btn btn-cyan btn-sm" data-download-artifact="${escapeHtml(artifact.id)}">Download</button>
        </div>
      </div>
      ${artifact.id === 'verifier-harness' ? '<p class="muted">FILE — Save to disk as <code>verifier_harness.py</code>; do not paste into your terminal. This downloadable starter maps to <code>src/verifier.py</code>.</p>' : ''}
      ${artifact.id === 'langgraph-checkpointer' ? '<p class="muted">FILE — Save to disk as <code>langgraph_triad_checkpointer.py</code>; do not paste into your terminal. This downloadable starter maps to <code>src/langgraph_triad_checkpointer.py</code>.</p>' : ''}
      <pre class="sim-console portfolio-yaml" id="artifact-${escapeHtml(artifact.id)}">${escapeHtml(artifact.content)}</pre>
    </div>
  `;
};
