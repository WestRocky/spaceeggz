import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

export const REFERENCE_COMMIT = 'd3aa85e90cb3c0dc870fb86c561c876cc21d1fb4';
export const BUILDER07_REFERENCE_COMMIT = '196164bb9c0624f239346a0e56789083a5b6f3b0';

export function referenceCommitFor(relPath) {
  if (relPath === 'templates/builder-07-tracing/tracing.py') {
    return BUILDER07_REFERENCE_COMMIT;
  }
  return REFERENCE_COMMIT;
}

export function referenceText(relPath) {
  const commit = referenceCommitFor(relPath);
  const shown = spawnSync('git', ['show', `${commit}:${relPath}`], { encoding: 'utf8' });
  if (shown.status !== 0) {
    throw new Error(shown.stderr || `unable to read ${relPath} from ${commit}`);
  }
  return shown.stdout;
}

export function assertReferenceText(relPath) {
  const commit = referenceCommitFor(relPath);
  const shown = spawnSync('git', ['show', `${commit}:${relPath}`], { encoding: 'utf8' });
  assert.equal(shown.status, 0, shown.stderr);
  return shown.stdout;
}
