/* ==========================================================================
   AGENTBOX // Fail-closed Tier 2 OIDC/Cosign Bundle Evaluator
   Checks published tier2_grade.json + tier2_grade.sigstore.json against the
   pinned candidate_sha and a pre-deployment CI cosign verify-blob manifest.
   Never flips live: true unless ALL four conditions hold.
   ========================================================================== */

(function (globalScope) {
  const PINNED_CANDIDATE_SHA = '01a0f3c4c353b1052e535ab9426ba8a86e9aaabd';
  const SHA40_LOWER_RE = /^[0-9a-f]{40}$/;
  const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
  const OIDC_ISSUER = 'https://token.actions.githubusercontent.com';
  const IDENTITY_REGEXP = '^https://github.com/WestRocky/spaceeggz-grader/';
  const TIER2_BADGE_LABEL = 'TIER 2 · EXTERNALLY ATTESTED (OIDC / COSIGN)';
  const TIER1_BADGE_LABEL = 'TIER 1 · CI-CHECKED (SELF-HOSTED REPO) · SELF-VERIFIED / UNATTESTED';

  function failClosed(reason) {
    return Object.freeze({
      live: false,
      attestation_tier: 'self_hosted_ci',
      badgeLabel: TIER1_BADGE_LABEL,
      candidate_sha: null,
      grade: null,
      sigstore: null,
      ciVerification: null,
      reason: String(reason || 'unverified')
    });
  }

  function parseJsonObject(raw) {
    if (raw == null) return null;
    let parsed = raw;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      try {
        parsed = JSON.parse(trimmed);
      } catch (_) {
        return null;
      }
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (Object.keys(parsed).length === 0) return null;
    return parsed;
  }

  function evaluateTier2Bundle(input) {
    const opts = input && typeof input === 'object' ? input : {};
    const expectedSha = String(opts.expectedSha || PINNED_CANDIDATE_SHA).trim();
    if (!SHA40_LOWER_RE.test(expectedSha)) {
      return failClosed('invalid_expected_sha');
    }

    // Condition 1: Both tier2_grade.json and tier2_grade.sigstore.json must be present & valid JSON objects.
    const grade = parseJsonObject(opts.gradeRaw);
    if (!grade) return failClosed('missing_or_invalid_grade_json');

    const sigstore = parseJsonObject(opts.sigstoreRaw);
    if (!sigstore) return failClosed('missing_or_invalid_sigstore_bundle');

    // Condition 2: candidate_sha must match the pinned 40-char lowercase immutable commit hash.
    const candidateSha = typeof grade.candidate_sha === 'string' ? grade.candidate_sha.trim() : '';
    if (!SHA40_LOWER_RE.test(candidateSha) || candidateSha !== expectedSha) {
      return failClosed('candidate_sha_mismatch');
    }

    // Condition 3: attestation_tier must strictly equal "external_oidc_attested".
    if (grade.attestation_tier !== 'external_oidc_attested') {
      return failClosed('attestation_tier_mismatch');
    }

    // Condition 4: Pre-deployment CI cosign verify-blob verification must have passed.
    const ci = parseJsonObject(opts.ciVerification);
    if (!ci || ci.cosign_verified !== true) {
      return failClosed('ci_cosign_verification_missing_or_failed');
    }
    if (ci.candidate_sha !== expectedSha) {
      return failClosed('ci_verification_sha_mismatch');
    }
    if (ci.attestation_tier !== 'external_oidc_attested') {
      return failClosed('ci_verification_tier_mismatch');
    }
    if (ci.certificate_oidc_issuer !== OIDC_ISSUER || ci.certificate_identity_regexp !== IDENTITY_REGEXP) {
      return failClosed('ci_verification_identity_mismatch');
    }
    if (typeof ci.grade_sha256 !== 'string' || !SHA256_HEX_RE.test(ci.grade_sha256)) {
      return failClosed('ci_verification_missing_grade_digest');
    }
    if (typeof ci.sigstore_sha256 !== 'string' || !SHA256_HEX_RE.test(ci.sigstore_sha256)) {
      return failClosed('ci_verification_missing_sigstore_digest');
    }
    if (opts.gradeSha256 && opts.gradeSha256 !== ci.grade_sha256) {
      return failClosed('grade_digest_mismatch');
    }
    if (opts.sigstoreSha256 && opts.sigstoreSha256 !== ci.sigstore_sha256) {
      return failClosed('sigstore_digest_mismatch');
    }

    return Object.freeze({
      live: true,
      attestation_tier: 'external_oidc_attested',
      badgeLabel: TIER2_BADGE_LABEL,
      candidate_sha: candidateSha,
      grade,
      sigstore,
      ciVerification: ci,
      reason: 'verified'
    });
  }


  const BLIND_GRADE_IDENTITY = 'https://github.com/WestRocky/spaceeggz-grader/.github/workflows/blind-grade.yml@refs/heads/main';
  const BLIND_GRADE_REPO = 'WestRocky/agentbox-capstone-template';
  const BLIND_GRADE_BADGE = 'Tier 2 · Blind-Grader Attested (Live)';

  function evaluateBlindGradeBundle(input) {
    const opts = input && typeof input === 'object' ? input : {};
    const expectedSha = String(opts.expectedSha || PINNED_CANDIDATE_SHA).trim();
    if (!SHA40_LOWER_RE.test(expectedSha)) return failClosed('invalid_expected_sha');
    const grade = parseJsonObject(opts.gradeRaw);
    if (!grade) return failClosed('missing_or_invalid_blind_grade_verdict');
    const sigstore = parseJsonObject(opts.sigstoreRaw);
    if (!sigstore) return failClosed('missing_or_invalid_blind_grade_bundle');
    if (grade.verdict !== 'PASS') return failClosed('blind_grade_verdict_not_pass');
    if (grade.candidate_repo !== BLIND_GRADE_REPO) return failClosed('candidate_repo_mismatch');
    const candidateSha = typeof grade.candidate_sha === 'string' ? grade.candidate_sha.trim() : '';
    if (!SHA40_LOWER_RE.test(candidateSha) || candidateSha !== expectedSha) return failClosed('candidate_sha_mismatch');
    const ci = parseJsonObject(opts.ciVerification);
    if (!ci || ci.cosign_verified !== true) return failClosed('ci_cosign_verification_missing_or_failed');
    if (ci.candidate_sha !== expectedSha) return failClosed('ci_verification_sha_mismatch');
    if (ci.candidate_repo !== BLIND_GRADE_REPO) return failClosed('ci_verification_repo_mismatch');
    if (ci.verdict !== 'PASS') return failClosed('ci_verification_verdict_mismatch');
    if (ci.certificate_identity !== BLIND_GRADE_IDENTITY || ci.certificate_oidc_issuer !== OIDC_ISSUER) {
      return failClosed('ci_verification_identity_mismatch');
    }
    if (typeof ci.grade_sha256 !== 'string' || !SHA256_HEX_RE.test(ci.grade_sha256)) return failClosed('ci_verification_missing_grade_digest');
    if (typeof ci.sigstore_sha256 !== 'string' || !SHA256_HEX_RE.test(ci.sigstore_sha256)) return failClosed('ci_verification_missing_sigstore_digest');
    if (opts.gradeSha256 && opts.gradeSha256 !== ci.grade_sha256) return failClosed('grade_digest_mismatch');
    if (opts.sigstoreSha256 && opts.sigstoreSha256 !== ci.sigstore_sha256) return failClosed('sigstore_digest_mismatch');
    return Object.freeze({
      live: true,
      attestation_tier: 'external_oidc_attested',
      badgeLabel: BLIND_GRADE_BADGE,
      candidate_sha: candidateSha,
      grade,
      sigstore,
      ciVerification: ci,
      reason: 'blind_grade_verified'
    });
  }


  async function sha256Hex(text) {
    if (text == null || typeof globalScope.crypto === 'undefined' || !globalScope.crypto.subtle) return '';
    const bytes = new TextEncoder().encode(String(text));
    const digest = await globalScope.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function loadBlindGradeStatus(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const fetchFn = opts.fetchFn || (typeof globalScope.fetch === 'function' ? globalScope.fetch.bind(globalScope) : null);
    if (!fetchFn) return getDefaultStatus();
    const basePath = String(opts.basePath || '/data').replace(/\/+$/, '');
    const [gradeRaw, sigstoreRaw, ciRaw] = await Promise.all([
      fetchTextOrNull(fetchFn, basePath + '/blind_grade_verdict.json'),
      fetchTextOrNull(fetchFn, basePath + '/blind_grade_verdict.sigstore.json'),
      fetchTextOrNull(fetchFn, basePath + '/blind_grade_ci_verification.json')
    ]);
    const gradeSha256 = await sha256Hex(gradeRaw);
    const sigstoreSha256 = await sha256Hex(sigstoreRaw);
    return evaluateBlindGradeBundle({
      gradeRaw,
      sigstoreRaw,
      ciVerification: ciRaw,
      gradeSha256,
      sigstoreSha256,
      expectedSha: opts.expectedSha || PINNED_CANDIDATE_SHA
    });
  }

  function getDefaultStatus() {
    return failClosed('missing_bundle');
  }

  async function fetchTextOrNull(fetchFn, url) {
    try {
      const res = await fetchFn(url, { cache: 'no-store' });
      if (!res || !res.ok) return null;
      return await res.text();
    } catch (_) {
      return null;
    }
  }

  async function loadReferenceTier2Status(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const fetchFn = opts.fetchFn || (typeof globalScope.fetch === 'function' ? globalScope.fetch.bind(globalScope) : null);
    if (!fetchFn) return getDefaultStatus();
    const basePath = String(opts.basePath || '/data').replace(/\/+$/, '');
    const [gradeRaw, sigstoreRaw, ciRaw] = await Promise.all([
      fetchTextOrNull(fetchFn, basePath + '/tier2_grade.json'),
      fetchTextOrNull(fetchFn, basePath + '/tier2_grade.sigstore.json'),
      fetchTextOrNull(fetchFn, basePath + '/tier2_ci_verification.json')
    ]);
    return evaluateTier2Bundle({
      gradeRaw,
      sigstoreRaw,
      ciVerification: ciRaw,
      expectedSha: opts.expectedSha || PINNED_CANDIDATE_SHA
    });
  }

  const api = Object.freeze({
    PINNED_CANDIDATE_SHA,
    OIDC_ISSUER,
    IDENTITY_REGEXP,
    TIER2_BADGE_LABEL,
    TIER1_BADGE_LABEL,
    evaluateTier2Bundle,
    getDefaultStatus,
    loadReferenceTier2Status,
    evaluateBlindGradeBundle,
    loadBlindGradeStatus,
    BLIND_GRADE_IDENTITY,
    BLIND_GRADE_BADGE
  });

  if (globalScope && typeof globalScope === 'object') {
    globalScope.AgentBox = globalScope.AgentBox || {};
    globalScope.AgentBox.Tier2Bundle = api;
    globalScope.AgentBox.REFERENCE_TIER2_STATUS = getDefaultStatus();
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
