#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

function usage() {
  console.error(`Usage:
  node scripts/compute-canonical-hashes.mjs <workflow.yml> <enforce_eval_gate.py>
  node scripts/compute-canonical-hashes.mjs --github owner/repo@ref [--workflow .github/workflows/agent-evals.yml] [--gate scripts/enforce_eval_gate.py]`);
  process.exit(1);
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

async function sha256Github(ownerRepo, ref, filePath) {
  const url = `https://api.github.com/repos/${ownerRepo}/contents/${filePath}?ref=${encodeURIComponent(ref)}`;
  const headers = {
    Accept: 'application/vnd.github.raw+json',
    'User-Agent': 'SpaceEggz-AgentBox',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error(`GitHub returned HTTP ${response.status} for ${filePath}@${ref}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  return createHash('sha256').update(bytes).digest('hex');
}

const args = process.argv.slice(2);
if (!args.length) usage();

if (args[0] === '--github') {
  const spec = String(args[1] || '');
  const match = spec.match(/^([^/@]+)\/([^/@]+)@(.+)$/);
  if (!match) usage();
  const workflowIdx = args.indexOf('--workflow');
  const gateIdx = args.indexOf('--gate');
  const workflowPath = workflowIdx >= 0 ? args[workflowIdx + 1] : '.github/workflows/agent-evals.yml';
  const gatePath = gateIdx >= 0 ? args[gateIdx + 1] : 'scripts/enforce_eval_gate.py';
  const ownerRepo = `${match[1]}/${match[2]}`;
  const workflowHash = await sha256Github(ownerRepo, match[3], workflowPath);
  const gateHash = await sha256Github(ownerRepo, match[3], gatePath);
  console.log(`EXPECTED_WORKFLOW_SHA256=${workflowHash}`);
  console.log(`EXPECTED_GATE_SCRIPT_SHA256=${gateHash}`);
} else {
  if (args.length < 2) usage();
  console.log(`EXPECTED_WORKFLOW_SHA256=${sha256File(args[0])}`);
  console.log(`EXPECTED_GATE_SCRIPT_SHA256=${sha256File(args[1])}`);
}
