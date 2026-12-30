#!/usr/bin/env node
/**
 * Dev-only helper: print raw and normalized fingerprints for shipped starters
 * and the d3aa85e9 reference implementations. Reads reference source from git
 * history and does not write those files into public/ or templates/.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fingerprintImplementation } from '../functions/_lib/implFingerprint.js';

const REFERENCE_COMMIT = 'd3aa85e90cb3c0dc870fb86c561c876cc21d1fb4';

const FILES = [
  ['builder-03', 'agent.py', 'templates/builder-03-evals/agent.py'],
  ['builder-04', 'memory.py', 'templates/builder-04-memory/memory.py'],
  ['builder-05', 'server.mjs', 'templates/builder-05-mcp-server/server.mjs'],
  ['builder-06', 'triad.py', 'templates/builder-06-orchestration/triad.py'],
  ['builder-07', 'tracing.py', 'templates/builder-07-tracing/tracing.py'],
  ['builder-08', 'server.mjs', 'templates/builder-08-deploy/server.mjs'],
  ['capstone', 'agent.py', 'templates/capstone/agent.py'],
  ['capstone', 'memory.py', 'templates/capstone/memory.py'],
  ['capstone', 'mcp_server.py', 'templates/capstone/mcp_server.py'],
  ['capstone', 'triad.py', 'templates/capstone/triad.py'],
  ['capstone', 'tracing.py', 'templates/capstone/tracing.py'],
  ['capstone', 'server.py', 'templates/capstone/server.py']
];

function sha256(text) {
  return createHash('sha256').update(text).digest('hex');
}

function referenceText(relPath) {
  const shown = spawnSync('git', ['show', `${REFERENCE_COMMIT}:${relPath}`], { encoding: 'utf8' });
  if (shown.status !== 0) {
    throw new Error(shown.stderr || `unable to read ${relPath} from ${REFERENCE_COMMIT}`);
  }
  return shown.stdout;
}

for (const [lessonId, filePath, diskPath] of FILES) {
  const starter = readFileSync(diskPath, 'utf8');
  const reference = referenceText(diskPath);
  const row = {
    lessonId,
    path: filePath,
    starterSha256: sha256(starter),
    referenceSha256: sha256(reference),
    starterFingerprint: await fingerprintImplementation(filePath, starter),
    referenceFingerprint: await fingerprintImplementation(filePath, reference)
  };
  console.log(JSON.stringify(row));
}
