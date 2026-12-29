#!/usr/bin/env node
/**
 * Fail-closed verification for the immutable Room 08 companion suite receipts.
 *
 * 1. Recompute SHA-256 of every published artifact and compare to manifest.json.
 * 2. Run offline `cosign verify-blob` on both Cosign bundles against the pinned
 *    GitHub OIDC identity `@refs/tags/room08-v1.0.1`.
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DATA_DIR = resolve(process.env.ROOM08_DATA_DIR || 'public/data/room08/v1.0.1');
const MANIFEST_PATH = resolve(DATA_DIR, 'manifest.json');
const EXPECTED_IDENTITY = 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/room08-egress-verify.yml@refs/tags/room08-v1.0.1';
const EXPECTED_ISSUER = 'https://token.actions.githubusercontent.com';

function fail(message) {
  console.error('[verify-room08] FAIL-CLOSED: ' + message);
  process.exit(1);
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function requireFile(rel) {
  const path = resolve(DATA_DIR, rel);
  if (!existsSync(path)) fail('missing artifact ' + rel);
  return path;
}

if (!existsSync(MANIFEST_PATH)) fail('missing manifest.json');

let manifest;
try {
  manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
} catch (err) {
  fail('invalid manifest.json: ' + err.message);
}

if (manifest.suite_version !== 'room08-v1.0.1') fail('suite_version mismatch');
if (manifest.grader_tag !== 'room08-v1.0.1') fail('grader_tag mismatch');
if (manifest.certificate_identity !== EXPECTED_IDENTITY) fail('certificate_identity mismatch');
if (manifest.certificate_oidc_issuer !== EXPECTED_ISSUER) fail('certificate_oidc_issuer mismatch');
if (manifest.corpus_file !== 'corpus.jsonl') fail('corpus_file mismatch');

const corpusPath = requireFile(manifest.corpus_file);
const corpusSha = sha256File(corpusPath);
if (corpusSha !== manifest.corpus_sha256) {
  fail('corpus SHA-256 mismatch (got ' + corpusSha + ', expected ' + manifest.corpus_sha256 + ')');
}
console.log('[verify-room08] corpus.jsonl SHA-256 ' + corpusSha);

const runs = manifest.runs && typeof manifest.runs === 'object' ? manifest.runs : null;
if (!runs || !runs.baseline || !runs.hardened) fail('manifest.runs must include baseline and hardened');

for (const name of ['baseline', 'hardened']) {
  const run = runs[name];
  const verdictPath = requireFile(run.verdict_file);
  const bundlePath = requireFile(run.bundle_file);
  const verdictSha = sha256File(verdictPath);
  const bundleSha = sha256File(bundlePath);
  if (verdictSha !== run.verdict_sha256) {
    fail(name + ' verdict SHA-256 mismatch (got ' + verdictSha + ', expected ' + run.verdict_sha256 + ')');
  }
  if (bundleSha !== run.bundle_sha256) {
    fail(name + ' bundle SHA-256 mismatch (got ' + bundleSha + ', expected ' + run.bundle_sha256 + ')');
  }
  console.log('[verify-room08] ' + name + ' verdict SHA-256 ' + verdictSha);
  console.log('[verify-room08] ' + name + ' bundle SHA-256 ' + bundleSha);

  let verdict;
  try {
    verdict = JSON.parse(readFileSync(verdictPath, 'utf8'));
  } catch (err) {
    fail(name + ' verdict JSON is invalid: ' + err.message);
  }
  if (String(verdict.candidate_sha || '') !== String(run.candidate_sha || '')) {
    fail(name + ' candidate_sha does not match the signed verdict');
  }
  if (String(verdict.github_run_id || '') !== String(run.github_run_id || '')) {
    fail(name + ' github_run_id does not match the signed verdict');
  }
  if (Boolean(verdict.passed) !== Boolean(run.passed)) {
    fail(name + ' passed flag does not match the signed verdict');
  }

  try {
    execFileSync(
      'cosign',
      [
        'verify-blob',
        '--bundle',
        bundlePath,
        '--certificate-identity',
        EXPECTED_IDENTITY,
        '--certificate-oidc-issuer',
        EXPECTED_ISSUER,
        '--offline',
        verdictPath
      ],
      { stdio: 'inherit' }
    );
  } catch (err) {
    fail(name + ' cosign verify-blob failed');
  }
  console.log('[verify-room08] ' + name + ' cosign verify-blob succeeded against @refs/tags/room08-v1.0.1');
}

console.log('[verify-room08] Room 08 companion suite receipts verified.');
