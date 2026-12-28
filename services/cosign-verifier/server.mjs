/**
 * Official Cosign CLI HTTP wrapper for Space Eggz Tier 2 attestation.
 *
 * Cryptographic verification is delegated to the pinned `cosign` binary.
 * This process never implements Sigstore, Fulcio, or Rekor itself.
 *
 * Dual-generation OIDC identity policy (strict fail-closed):
 *   - OIDC Issuer (both generations): https://token.actions.githubusercontent.com
 *   - Legacy v1.0.0 policy ("v1"): exact pinned workflow identities for archived
 *     v1.0.0 attestations (e.g. sha256:bbbd77db… / Run #52185962686).
 *   - Open-runner v2.x policy ("v2"): exact tag-pinned grade-submission.yml regex:
 *     ^https://github\.com/WestRocky/spaceeggz-grader/\.github/workflows/grade-submission\.yml@refs/tags/v2\.[0-9]+\.[0-9]+$
 */

import { execFile } from 'node:child_process';
import { createHash, timingSafeEqual, X509Certificate } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVICE_NAME = 'spaceeggz-cosign-verifier';
export const OIDC_ISSUER = 'https://token.actions.githubusercontent.com';

export const V2_IDENTITY_REGEXP =
  '^https://github\\.com/WestRocky/spaceeggz-grader/\\.github/workflows/grade-submission\\.yml@refs/tags/v2\\.[0-9]+\\.[0-9]+$';

// Backwards-compatible alias now strictly pinned to v2.x open-runner tag releases.
export const CERTIFICATE_IDENTITY_REGEXP = V2_IDENTITY_REGEXP;

export const BLIND_GRADE_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/blind-grade.yml@refs/heads/main';

export const LEGACY_TIER2_ATTEST_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/tier2-attest.yml@refs/heads/main';

export const LEGACY_V1_IDENTITIES = Object.freeze([
  BLIND_GRADE_IDENTITY,
  LEGACY_TIER2_ATTEST_IDENTITY
]);

export const COSIGN_TIMEOUT_MS = 15_000;
export const MAX_BODY_BYTES = 1_048_576;

const V2_IDENTITY_RE = new RegExp(V2_IDENTITY_REGEXP);
const LEGACY_V1_SET = new Set(LEGACY_V1_IDENTITIES);
const VERIFY_PATHS = new Set(['/', '/verify']);

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(payload)
  });
  res.end(payload);
}

function fail(status, reason) {
  return { status, body: { verified: false, reason } };
}

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  if (a.length !== b.length) {
    timingSafeEqual(a, a);
    return false;
  }
  return timingSafeEqual(a, b);
}

function serializeBundle(bundle) {
  if (bundle == null) return '';
  if (typeof bundle === 'string') return bundle.trim();
  if (typeof bundle === 'object') {
    try {
      return JSON.stringify(bundle);
    } catch {
      return '';
    }
  }
  return '';
}

function parseBundleObject(bundle) {
  if (bundle && typeof bundle === 'object') return bundle;
  if (typeof bundle === 'string') {
    try {
      return JSON.parse(bundle);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Best-effort extraction of the Fulcio X.509 URI SAN from a Sigstore bundle.
 * Used only to surface the exact verified OIDC subject in the JSON response;
 * cryptographic enforcement is always performed by the pinned `cosign` CLI.
 */
export function extractBundleCertificateSubject(bundle) {
  const parsed = parseBundleObject(bundle);
  if (!parsed || typeof parsed !== 'object') return null;
  const vm = parsed.verificationMaterial;
  const rawBytes =
    vm?.certificate?.rawBytes ||
    vm?.x509CertificateChain?.certificates?.[0]?.rawBytes;
  if (typeof rawBytes !== 'string' || !rawBytes.trim()) return null;
  try {
    const der = Buffer.from(rawBytes, 'base64');
    const cert = new X509Certificate(der);
    const san = String(cert.subjectAltName || '');
    const match = san.match(/URI:([^,\s]+)/);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}

/**
 * Classifies a candidate certificate_identity against the dual-generation policy.
 * Returns { ok: true, grader_policy: 'v1' | 'v2', exactIdentity } or { ok: false, reason }.
 */
export function classifyCertificateIdentity(identity) {
  const trimmed = trim(identity);
  if (!trimmed) {
    return { ok: false, reason: 'certificate_identity is empty' };
  }
  if (V2_IDENTITY_RE.test(trimmed)) {
    return { ok: true, grader_policy: 'v2', exactIdentity: trimmed };
  }
  if (LEGACY_V1_SET.has(trimmed)) {
    return { ok: true, grader_policy: 'v1', exactIdentity: trimmed };
  }
  return {
    ok: false,
    reason:
      'certificate_identity rejected by fail-closed policy (must match v2.x grade-submission.yml tag release or archived v1.0.0 identity)'
  };
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortKeys(value[key]);
    return out;
  }
  return value;
}

export function canonicalAttestationPayload(attestation) {
  if (typeof attestation === 'string') return attestation;
  if (!attestation || typeof attestation !== 'object' || Array.isArray(attestation)) return '';
  return `${JSON.stringify(sortKeys(attestation), null, 2)}\n`;
}

export function cosignVerifyBlobArgs({ bundlePath, payloadPath, certificateIdentity, identityRegexp }) {
  const identityArgs = certificateIdentity
    ? ['--certificate-identity', certificateIdentity]
    : ['--certificate-identity-regexp', identityRegexp || V2_IDENTITY_REGEXP];
  return [
    'verify-blob',
    '--bundle',
    bundlePath,
    '--certificate-oidc-issuer',
    OIDC_ISSUER,
    ...identityArgs,
    payloadPath
  ];
}

function authorized(req, apiKey) {
  if (!apiKey) return true;
  const header = trim(req.headers.authorization);
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  return safeEqual(match[1], apiKey);
}

function readBody(req, limit = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function runCosign(bin, args, timeoutMs) {
  return new Promise((resolve) => {
    execFile(
      bin,
      args,
      { timeout: timeoutMs, maxBuffer: 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (!error) {
          resolve({ ok: true, stdout: String(stdout || ''), stderr: String(stderr || '') });
          return;
        }
        const timedOut = error.killed || error.code === 'ETIMEDOUT' || error.signal === 'SIGTERM';
        const missing = error.code === 'ENOENT';
        resolve({
          ok: false,
          timedOut,
          missing,
          code: error.code,
          stdout: String(stdout || ''),
          stderr: String(stderr || error.message || 'cosign verify-blob failed')
        });
      }
    );
  });
}

export async function verifyRequest(body, options = {}) {
  const apiIssuer = trim(body?.certificate_oidc_issuer);
  if (apiIssuer && apiIssuer !== OIDC_ISSUER) {
    return fail(403, 'certificate_oidc_issuer must be https://token.actions.githubusercontent.com');
  }

  const requiredPolicy = trim(body?.required_policy || body?.grader_policy).toLowerCase();
  if (requiredPolicy && requiredPolicy !== 'v1' && requiredPolicy !== 'v2') {
    return fail(422, 'required_policy must be "v1" or "v2"');
  }

  const explicitIdentity = trim(body?.certificate_identity);
  const extractedSubject = extractBundleCertificateSubject(body?.bundle);

  let graderPolicy = 'v2';
  let exactIdentity = '';
  let identityRegexp = V2_IDENTITY_REGEXP;

  if (explicitIdentity) {
    const classified = classifyCertificateIdentity(explicitIdentity);
    if (!classified.ok) {
      return fail(403, classified.reason);
    }
    graderPolicy = classified.grader_policy;
    exactIdentity = classified.exactIdentity;
    identityRegexp = '';
  } else if (extractedSubject) {
    const classified = classifyCertificateIdentity(extractedSubject);
    if (!classified.ok) {
      return fail(403, classified.reason);
    }
    graderPolicy = classified.grader_policy;
    exactIdentity = classified.exactIdentity;
    identityRegexp = '';
  } else if (requiredPolicy === 'v1') {
    return fail(403, 'explicit archived v1.0.0 certificate_identity is required for v1 policy');
  }

  if (requiredPolicy && graderPolicy !== requiredPolicy) {
    return fail(403, `certificate_identity matched policy "${graderPolicy}" but "${requiredPolicy}" is required`);
  }

  const serializedBundle = serializeBundle(body?.bundle);
  if (!serializedBundle) {
    return fail(422, 'bundle is required');
  }

  const expectedSha = trim(body?.bundle_sha256).toLowerCase().replace(/^sha256:/, '');
  if (expectedSha) {
    if (!/^[0-9a-f]{64}$/.test(expectedSha)) {
      return fail(422, 'bundle_sha256 must be a 64-character hex digest');
    }
    if (sha256Hex(serializedBundle) !== expectedSha) {
      return fail(422, 'bundle_sha256 does not match the Sigstore bundle');
    }
  }

  const payload = typeof body?.payload === 'string' && body.payload
    ? body.payload
    : canonicalAttestationPayload(body?.attestation);
  if (!payload) {
    return fail(422, 'attestation payload is required');
  }

  const verifiedSha256 = sha256Hex(payload);

  const bin = trim(options.cosignBin || process.env.COSIGN_BIN) || 'cosign';
  const timeoutMs = Number(options.timeoutMs || process.env.COSIGN_TIMEOUT_MS) || COSIGN_TIMEOUT_MS;
  let workDir = '';
  try {
    workDir = await mkdtemp(path.join(os.tmpdir(), 'spaceeggz-cosign-'));
    const bundlePath = path.join(workDir, 'bundle.sigstore.json');
    const payloadPath = path.join(workDir, 'attestation.json');
    await writeFile(bundlePath, serializedBundle, 'utf8');
    await writeFile(payloadPath, payload, 'utf8');
    const result = await runCosign(
      bin,
      cosignVerifyBlobArgs({
        bundlePath,
        payloadPath,
        certificateIdentity: exactIdentity || undefined,
        identityRegexp: identityRegexp || undefined
      }),
      timeoutMs
    );
    if (!result.ok) {
      if (result.missing) return fail(422, 'cosign binary is not available');
      if (result.timedOut) return fail(422, 'cosign verify-blob timed out');
      const detail = trim(result.stderr || result.stdout) || 'cosign verify-blob failed';
      return fail(422, detail.slice(0, 500));
    }
    const verifiedSubject = exactIdentity || extractedSubject || V2_IDENTITY_REGEXP;
    return {
      status: 200,
      body: {
        verified: true,
        grader_policy: graderPolicy,
        oidc_subject: verifiedSubject,
        certificate_identity: verifiedSubject,
        certificate_oidc_issuer: OIDC_ISSUER,
        verified_sha256: verifiedSha256
      }
    };
  } catch (err) {
    return fail(422, trim(err && err.message) || 'cosign verification failed');
  } finally {
    if (workDir) {
      await rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

export async function handleRequest(req, res, options = {}) {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (req.method === 'GET' && url.pathname === '/healthz') {
    json(res, 200, { ok: true, service: SERVICE_NAME, policies: ['v1', 'v2'] });
    return;
  }

  if (req.method === 'POST' && VERIFY_PATHS.has(url.pathname)) {
    const apiKey = trim(options.apiKey ?? process.env.COSIGN_VERIFIER_API_KEY);
    if (!authorized(req, apiKey)) {
      json(res, 401, { verified: false, reason: 'unauthorized' });
      return;
    }

    let parsed;
    try {
      const raw = await readBody(req);
      parsed = raw ? JSON.parse(raw) : {};
    } catch (err) {
      const status = err && err.status === 413 ? 413 : 422;
      json(res, status, { verified: false, reason: status === 413 ? 'payload too large' : 'request body must be JSON' });
      return;
    }

    const result = await verifyRequest(parsed, options);
    json(res, result.status, result.body);
    return;
  }

  json(res, 404, { verified: false, reason: 'not found' });
}

export function createVerifierServer(options = {}) {
  return http.createServer((req, res) => {
    handleRequest(req, res, options).catch(() => {
      if (!res.headersSent) json(res, 422, { verified: false, reason: 'internal verifier error' });
    });
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 8080;
  const server = createVerifierServer();
  server.listen(port, '0.0.0.0', () => {
    process.stdout.write(`${SERVICE_NAME} listening on ${port}\n`);
  });
}
