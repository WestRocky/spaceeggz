#!/usr/bin/env node
// Deterministic, fail-closed ingestion of signed main-branch provenance.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = 'WestRocky/agentbox-capstone-template';
const WORKFLOW = '.github/workflows/eval-verify.yml';
const IDENTITY = 'https://github.com/' + REPO + '/' + WORKFLOW + '@refs/heads/main';
const ISSUER = 'https://token.actions.githubusercontent.com';
const KEYS = [...Array.from({ length: 10 }, (_, i) => 'room-' + String(i).padStart(2, '0')), 'capstone'];
const VERIFIED = 'CI Matrix · OIDC';
const PENDING = 'Matrix Spec Ready · Awaiting Run';
const sha256 = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}
function readRegular(file) {
  const stat = fs.lstatSync(file);
  requireThat(stat.isFile() && !stat.isSymbolicLink(), 'not a regular file: ' + file);
  return fs.readFileSync(file);
}
function readJson(file) { return JSON.parse(readRegular(file).toString('utf8')); }

export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

export function parseModule(source) {
  const start = source.indexOf('  const data = ');
  const end = source.indexOf('\n};\n', start);
  requireThat(start >= 0 && end > start, 'canonical frontend module has unexpected format');
  const context = { window: {} };
  vm.runInNewContext(source, context, { timeout: 1000 });
  const data = JSON.parse(JSON.stringify(context.window.AgentBox.provenance_manifest));
  return { data, before: source.slice(0, start), after: source.slice(end + 4) };
}

export function serializeModule(parsed, data) {
  return parsed.before + '  const data = ' + JSON.stringify(data, null, 2) + ';\n' + parsed.after;
}

export function verifySignature(manifestPath, bundlePath, cosign = 'cosign') {
  const result = spawnSync(cosign, [
    'verify-blob', '--bundle', bundlePath,
    '--certificate-identity', IDENTITY,
    '--certificate-oidc-issuer', ISSUER,
    manifestPath
  ], { encoding: 'utf8' });
  requireThat(!result.error && result.status === 0,
    'Cosign verification failed: ' + (result.error ? result.error.message : String(result.stderr || result.stdout).trim()));
}

function junitCounts(bytes, room) {
  const xml = bytes.toString('utf8');
  requireThat(!/<!DOCTYPE|<!ENTITY/i.test(xml), room + ': unsafe XML');
  const cases = xml.match(/<testcase\b[^>]*?(?:\/>|>[\s\S]*?<\/testcase>)/g) || [];
  requireThat(cases.length > 0, room + ': no JUnit test cases');
  for (const c of cases) {
    requireThat(!/<(?:failure|error|skipped)\b/.test(c), room + ': JUnit contains a failure, error, or skip');
  }
  for (const suite of xml.match(/<(?:testsuite|testsuites)\b[^>]*>/g) || []) {
    for (const attr of ['failures', 'errors', 'skipped']) {
      const m = suite.match(new RegExp('\\b' + attr + '=["\\x27](\\d+)["\\x27]'));
      if (m) requireThat(Number(m[1]) === 0, room + ': nonzero JUnit ' + attr);
    }
  }
  return cases.length;
}

function successful(item, label) {
  requireThat(item && item.status === 'completed' && item.conclusion === 'success', label + ' did not succeed');
}

function validateKernelProof(proof) {
  const fail = (message) => requireThat(false, 'room-08: ' + message);
  if (!proof || proof.schema_version !== '1.0.0' || proof.room_id !== 'room-08' || proof.status !== 'PASS') fail('sandbox kernel proof did not pass');
  const checks = proof.checks;
  const expected = ['network_isolation', 'non_root', 'process_security', 'read_only_etc', 'read_only_root', 'seccomp'];
  if (!checks || Object.keys(checks).sort().join(',') !== expected.sort().join(',')) fail('incomplete sandbox kernel proof');
  if (expected.some((k) => !checks[k] || checks[k].passed !== true)) fail('failed sandbox kernel check');
  const net = checks.network_isolation;
  if (net.target !== '169.254.169.254:80' || !['ENETUNREACH', 'EAI_AGAIN'].includes(net.error)) fail('invalid network isolation evidence');
  for (const [key, target] of [['read_only_etc', '/etc/pwned'], ['read_only_root', '/tmp_escape']]) {
    if (checks[key].path !== target || !['EROFS', 'EACCES'].includes(checks[key].error)) fail('invalid read-only filesystem evidence');
  }
  if (checks.non_root.euid !== 65534 || checks.non_root.egid !== 65534) fail('invalid non-root evidence');
  const calls = checks.seccomp.calls;
  if (!calls || !['ptrace', 'mount', 'unshare', 'bpf', 'kexec_load'].every((k) => Object.hasOwn(calls, k))) fail('incomplete seccomp evidence');
  if (Object.values(calls).some((c) => !c || c.passed !== true || c.errno !== 1 || c.return_value !== -1)) fail('invalid seccomp evidence');
  const security = checks.process_security;
  if (security.Seccomp !== '2' || security.NoNewPrivs !== '1') fail('seccomp or no-new-privileges not active');
  if (['CapEff', 'CapPrm', 'CapBnd'].some((k) => typeof security[k] !== 'string' || !/^0+$/.test(security[k]))) fail('container retains capabilities');
}

export function buildFrontendManifest({ manifestBytes, bundleBytes, run, jobs, artifactsDir, current }) {
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  JSON.parse(bundleBytes.toString('utf8'));
  const legacy = manifest.schema_version === '1.0.0';
  requireThat(legacy || manifest.schema_version === '2.0.0', 'unsupported manifest schema');
  requireThat(manifest.repository === REPO, 'manifest repository mismatch');
  requireThat(manifest.provenance_tier === 'self_hosted_oidc_cosign', 'manifest provenance tier mismatch');
  requireThat(/^[0-9a-f]{40}$/.test(manifest.commit_sha || ''), 'invalid commit SHA');
  const runId = String(manifest.workflow_run_id || '');
  requireThat(/^\d+$/.test(runId), 'invalid workflow run ID');
  successful(run, 'workflow run');
  requireThat(String(run.id) === runId, 'workflow run ID mismatch');
  requireThat(run.head_branch === 'main', 'only main runs can be ingested');
  requireThat(['push', 'workflow_dispatch'].includes(run.event), 'pull request or unsupported run event');
  requireThat(run.head_sha === manifest.commit_sha, 'workflow run commit mismatch');
  requireThat(run.path === WORKFLOW, 'workflow path mismatch');
  requireThat(run.repository && run.repository.full_name === REPO, 'workflow run repository mismatch');
  const base = 'https://github.com/' + REPO + '/actions/runs/' + runId;
  requireThat(run.html_url === base, 'workflow run URL mismatch');
  if (!legacy) {
    requireThat(manifest.workflow_path === WORKFLOW, 'signed workflow path mismatch');
    requireThat(manifest.workflow_ref === 'refs/heads/main', 'signed workflow ref is not main');
    requireThat(String(manifest.workflow_run_attempt) === String(run.run_attempt), 'workflow run attempt mismatch');
  }
  const jobList = Array.isArray(jobs) ? jobs : jobs.jobs;
  requireThat(Array.isArray(jobList), 'missing GitHub jobs');
  if (!Array.isArray(jobs) && jobs.total_count != null) {
    requireThat(jobs.total_count === jobList.length, 'incomplete GitHub jobs response');
  }
  function findJob(name) {
    const matches = jobList.filter((j) => j.name === name);
    requireThat(matches.length === 1, 'expected exactly one job named ' + name);
    const job = matches[0];
    successful(job, name);
    requireThat(/^\d+$/.test(String(job.id)), name + ': invalid job ID');
    requireThat(String(job.run_id) === runId && job.head_sha === manifest.commit_sha, name + ': run or commit mismatch');
    requireThat(job.html_url === base + '/job/' + job.id, name + ': job URL mismatch');
    return job;
  }
  const signing = findJob('Sign Provenance (OIDC + Cosign)');
  if (!legacy) findJob('Aggregate Provenance (11 Artifacts)');

  const subjects = manifest.subjects && manifest.subjects.room_matrix_artifacts;
  requireThat(subjects && typeof subjects === 'object' && !Array.isArray(subjects), 'missing room artifacts');
  const present = Object.keys(subjects);
  requireThat(present.length > 0 && present.every((k) => KEYS.includes(k)), 'unknown or empty room artifact set');
  if (!legacy) requireThat(present.length === KEYS.length && KEYS.every((k) => present.includes(k)), 'expected exactly 11 room artifacts');
  requireThat(Array.isArray(current.artifacts) && current.artifacts.length === KEYS.length, 'current frontend manifest must contain 11 rows');

  const artifacts = KEYS.map((key, index) => {
    const old = current.artifacts[index];
    const id = key === 'capstone' ? 'CAPSTONE' : key.toUpperCase();
    requireThat(old.artifactId === id && old.roomKey === key, 'frontend row order mismatch');
    const subject = subjects[key];
    if (!subject) {
      return {
        artifactId: id, roomKey: key, title: old.title, status: PENDING,
        tests: null, passed: null, assertions: null, jobId: null, jobName: null, jobUrl: null,
        workflowSpecUrl: old.workflowSpecUrl, runId: null, commitSha: null,
        artifactName: null, sha256: null, sha256Basis: null, evidencePath: null
      };
    }
    const job = findJob('Room Evidence (' + key + ')');
    const dir = path.join(artifactsDir, key + '-evidence');
    requireThat(/^[0-9a-f]{64}$/.test(subject.sha256 || ''), key + ': invalid artifact digest');
    let tests, assertions;
    const extra = {};
    if (legacy) {
      requireThat(subject.junit_xml === key + '-junit.xml', key + ': unexpected JUnit filename');
      const junit = readRegular(path.join(dir, subject.junit_xml));
      requireThat(sha256(junit) === subject.sha256 && junit.length === subject.bytes, key + ': JUnit digest mismatch');
      tests = junitCounts(junit, key);
      requireThat(old.commitSha === manifest.commit_sha && old.sha256 === subject.sha256 &&
        old.tests === tests && Number.isInteger(old.assertions) && old.assertions > 0,
        key + ': legacy assertion count is unavailable for this signed artifact');
      assertions = old.assertions;
    } else {
      requireThat(subject.artifact_name === key + '-evidence', key + ': artifact name mismatch');
      const curriculum = Object.values(subjects).some((entry) => entry && entry.primary_evidence !== undefined);
      const hasKernelProof = key === 'room-08' && (curriculum || Boolean(subject.files && subject.files['sandbox_kernel_proof.json']));
      const names = ['junit.xml', 'eval_summary.json', ...(hasKernelProof ? ['sandbox_kernel_proof.json'] : [])];
      requireThat(subject.files && Object.keys(subject.files).sort().join(',') === [...names].sort().join(','), key + ': invalid file set');
      const files = {};
      for (const name of names) {
        const bytes = readRegular(path.join(dir, name));
        const recorded = subject.files[name];
        requireThat(recorded.path === 'artifacts/' + key + '/' + name, key + ': unexpected artifact path');
        requireThat(recorded.sha256 === sha256(bytes) && recorded.bytes === bytes.length, key + ': digest mismatch for ' + name);
        files[name] = bytes;
      }
      requireThat(sha256(canonical(subject.files)) === subject.sha256, key + ': canonical artifact digest mismatch');
      const summary = JSON.parse(files['eval_summary.json'].toString('utf8'));
      tests = junitCounts(files['junit.xml'], key);
      requireThat(summary.schema_version === '2.0.0' && summary.room_id === key && summary.status === 'PASS', key + ': invalid evaluation summary');
      requireThat(summary.repository === REPO && summary.commit_sha === manifest.commit_sha &&
        String(summary.workflow_run_id) === runId, key + ': evaluation summary provenance mismatch');
      requireThat(summary.junit_sha256 === subject.files['junit.xml'].sha256, key + ': summary JUnit digest mismatch');
      requireThat(subject.tests === tests && subject.passed === tests && subject.skipped === 0 &&
        summary.total === tests && summary.passed === tests && summary.failed === 0 && summary.skipped === 0,
        key + ': test counts disagree');
      requireThat(Number.isInteger(subject.assertions) && subject.assertions > 0 && summary.assertions === subject.assertions,
        key + ': invalid assertion count');
      assertions = subject.assertions;
      if (subject.primary_evidence !== undefined) {
        requireThat(Array.isArray(subject.primary_evidence) && subject.primary_evidence.length > 0, key + ': invalid primary evidence');
        extra.primaryEvidence = subject.primary_evidence.map((entry) => {
          requireThat(entry && typeof entry.path === 'string' && /^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(entry.path) &&
            !entry.path.split('/').some((part) => part === '.' || part === '..') && /^[0-9a-f]{64}$/.test(entry.sha256 || ''),
            key + ': invalid primary evidence entry');
          requireThat(key !== 'room-03' || !entry.path.endsWith('.n8n.json'), 'room-03: legacy n8n workflow is not primary evidence');
          return {
            path: entry.path, sha256: entry.sha256,
            url: 'https://github.com/' + REPO + '/blob/' + manifest.commit_sha + '/' + entry.path
          };
        });
      }
      if (hasKernelProof) {
        const recorded = subject.files['sandbox_kernel_proof.json'];
        requireThat(summary.sandbox_kernel_proof_sha256 === recorded.sha256, 'room-08: summary kernel proof digest mismatch');
        const proof = JSON.parse(files['sandbox_kernel_proof.json'].toString('utf8'));
        validateKernelProof(proof);
        extra.sandboxKernelProof = {
          path: recorded.path, url: '/data/sandbox_kernel_proof.json',
          sha256: recorded.sha256, bytes: recorded.bytes, status: proof.status, checks: proof.checks
        };
      }
    }
    return {
      artifactId: id, roomKey: key, title: old.title, status: VERIFIED,
      tests, passed: tests, assertions,
      jobId: String(job.id), jobName: job.name, jobUrl: job.html_url,
      workflowSpecUrl: legacy ? old.workflowSpecUrl :
        'https://github.com/' + REPO + '/blob/' + manifest.commit_sha + '/' + WORKFLOW,
      runId, commitSha: manifest.commit_sha, artifactName: key + '-evidence',
      sha256: subject.sha256,
      sha256Basis: legacy ? 'JUnit XML' : extra.sandboxKernelProof
        ? 'JUnit XML + evaluation summary + kernel proof' : 'JUnit XML + evaluation summary',
      evidencePath: legacy && old.commitSha === manifest.commit_sha ? old.evidencePath : null,
      ...extra
    };
  });

  if (!legacy) {
    const cap = artifacts[artifacts.length - 1];
    requireThat(manifest.totals && manifest.totals.artifacts === 11 &&
      manifest.totals.tests === cap.tests && manifest.totals.passed === cap.passed &&
      manifest.totals.assertions === cap.assertions, 'aggregate totals mismatch');
  }
  return {
    schemaVersion: '1.0.0',
    repository: REPO,
    workflowPath: WORKFLOW,
    workflowRef: 'refs/heads/main',
    certificateIdentity: IDENTITY,
    certificateOidcIssuer: ISSUER,
    commitSha: manifest.commit_sha,
    workflowRunId: runId,
    workflowRunUrl: base,
    signingJobUrl: signing.html_url,
    signedManifestSha256: sha256(manifestBytes),
    signatureBundleSha256: sha256(bundleBytes),
    artifacts
  };
}

function main() {
  const args = process.argv.slice(2);
  const options = {};
  const allowed = new Set(['--manifest', '--bundle', '--run', '--jobs', '--artifacts-dir', '--root', '--cosign']);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--check') { options.check = true; continue; }
    requireThat(allowed.has(arg) && i + 1 < args.length, 'unknown or incomplete argument: ' + arg);
    options[arg.slice(2)] = args[++i];
  }
  for (const name of ['manifest', 'bundle', 'run', 'jobs', 'artifacts-dir']) {
    requireThat(options[name], 'missing --' + name + '; see docs/ci-matrix-11-of-11-patch.md');
  }
  const root = path.resolve(options.root || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const manifestBytes = readRegular(options.manifest);
  const bundleBytes = readRegular(options.bundle);
  verifySignature(options.manifest, options.bundle, options.cosign || 'cosign');
  const modulePath = path.join(root, 'public/js/data/provenanceManifest.js');
  const original = readRegular(modulePath).toString('utf8');
  const parsed = parseModule(original);
  const data = buildFrontendManifest({
    manifestBytes, bundleBytes,
    run: readJson(options.run), jobs: readJson(options.jobs),
    artifactsDir: options['artifacts-dir'], current: parsed.data
  });
  const outputs = [
    [modulePath, Buffer.from(serializeModule(parsed, data))],
    [path.join(root, 'public/data/provenance_manifest.json'), manifestBytes],
    [path.join(root, 'public/data/provenance_manifest.sigstore.json'), bundleBytes]
  ];
  const kernel = data.artifacts.find((row) => row.roomKey === 'room-08')?.sandboxKernelProof;
  if (kernel) {
    outputs.push([path.join(root, 'public/data/sandbox_kernel_proof.json'),
      readRegular(path.join(options['artifacts-dir'], 'room-08-evidence', 'sandbox_kernel_proof.json'))]);
  }
  if (options.check) {
    for (const [file, bytes] of outputs) {
      requireThat(fs.existsSync(file) && readRegular(file).equals(bytes), 'out of date: ' + path.relative(root, file));
    }
  } else {
    for (const [file, bytes] of outputs) {
      const temp = file + '.tmp-' + process.pid;
      fs.writeFileSync(temp, bytes, { flag: 'wx' });
      fs.renameSync(temp, file);
    }
  }
  const count = data.artifacts.filter((r) => r.status === VERIFIED).length;
  console.log((options.check ? 'Checked' : 'Ingested') + ' signed main provenance: ' + count + '/11 artifacts, run ' + data.workflowRunId);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error('FAIL-CLOSED: ' + error.message);
    process.exitCode = 1;
  }
}
