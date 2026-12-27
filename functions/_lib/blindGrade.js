const BLIND_GRADE_IDENTITY =
  'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/blind-grade.yml@refs/heads/main';
const BLIND_GRADE_ISSUER = 'https://token.actions.githubusercontent.com';
const PINNED_CANDIDATE_REPO = 'WestRocky/agentbox-capstone-template';
const PINNED_CANDIDATE_SHA = '01a0f3c4c353b1052e535ab9426ba8a86e9aaabd';

function fail(status, error) {
  return { ok: false, status, error };
}

function trim(value) {
  return String(value == null ? '' : value).trim();
}

export function bindBlindGradeVerdict(verdict, expectedSha = PINNED_CANDIDATE_SHA) {
  if (!verdict || typeof verdict !== 'object' || Array.isArray(verdict)) {
    return fail(422, 'blind_grade_verdict.json is missing or invalid.');
  }
  if (verdict.verdict !== 'PASS') {
    return fail(422, 'Blind-grade verdict is not PASS.');
  }
  if (verdict.candidate_repo !== PINNED_CANDIDATE_REPO) {
    return fail(422, 'Blind-grade candidate_repo mismatch.');
  }
  const sha = trim(verdict.candidate_sha).toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(sha) || sha !== expectedSha) {
    return fail(422, 'Blind-grade candidate_sha mismatch.');
  }
  return { ok: true };
}

export async function verifyBlindGradeBundle(body, env = {}, fetchImpl = globalThis.fetch) {
  const verifyUrl = trim(env.TIER2_COSIGN_VERIFY_URL);
  if (!verifyUrl) {
    return fail(503, 'TIER2_COSIGN_VERIFY_URL is not configured. Tier 2 attestation is fail-closed.');
  }

  const payload = typeof body?.blind_grade_verdict === 'string'
    ? body.blind_grade_verdict
    : (typeof body?.payload === 'string' ? body.payload : '');
  const bundle = body?.blind_grade_verdict_sigstore ?? body?.bundle;
  if (!payload || bundle == null || bundle === '') {
    return fail(422, 'blind_grade_verdict.json and blind_grade_verdict.sigstore.json are required.');
  }

  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const verifierKey = trim(env.COSIGN_VERIFIER_API_KEY);
  if (verifierKey) headers.Authorization = 'Bearer ' + verifierKey;

  let response;
  try {
    response = await fetchImpl(verifyUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        payload,
        bundle,
        certificate_identity: BLIND_GRADE_IDENTITY,
        certificate_oidc_issuer: BLIND_GRADE_ISSUER
      })
    });
  } catch {
    return fail(503, 'Cosign verifier request failed. Tier 2 attestation is fail-closed.');
  }
  if (!response || response.status !== 200) {
    return fail(422, 'Cosign verifier did not return HTTP 200. Tier 2 attestation is fail-closed.');
  }
  let verifiedBody = null;
  try {
    verifiedBody = await response.json();
  } catch {
    return fail(422, 'Cosign verifier returned a non-JSON body.');
  }
  if (!verifiedBody || verifiedBody.verified !== true) {
    return fail(422, 'Cosign verifier did not return { verified: true }.');
  }

  let verdict;
  try {
    verdict = JSON.parse(payload);
  } catch {
    return fail(422, 'blind_grade_verdict.json is not valid JSON.');
  }
  const bound = bindBlindGradeVerdict(verdict, PINNED_CANDIDATE_SHA);
  if (!bound.ok) return bound;
  return {
    ok: true,
    tier2: true,
    badge: 'Tier 2 · Blind-Grader Attested (Live)',
    verdict
  };
}

export function isBlindGradeRequest(body) {
  return Boolean(body && (body.blind_grade_verdict != null || body.attestation_kind === 'blind_grade'));
}
