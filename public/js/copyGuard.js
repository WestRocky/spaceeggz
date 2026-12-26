/* ==========================================================================
   AGENTBOX // Honest prestige-copy guard
   "Verified Credential / 1% OPS" is legal only after a live Tier 2
   OIDC/Cosign attestation. Local browser progress and Tier 1 self-verified
   standing never unlock that label.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.CopyGuard = (function () {
  const PRESTIGE_COPY = 'Verified Credential / 1% OPS';
  const PRESTIGE_RE = /Verified Credential\s*\/\s*1%\s*OPS/i;

  function attestationOf(source) {
    if (!source || typeof source !== 'object') return null;
    if (source.attestation && typeof source.attestation === 'object') return source.attestation;
    return source;
  }

  function verifiedTier2Records(source) {
    const rows = source && Array.isArray(source.tier2Attestations) ? source.tier2Attestations : [];
    return rows.filter((row) => row && row.verification_status === 'external_oidc_attested');
  }

  function isTier2Attested(source) {
    if (verifiedTier2Records(source).length) return true;
    const attestation = attestationOf(source);
    if (!attestation) return false;
    if (String(attestation.verification_status || '').trim() === 'external_oidc_attested') {
      const issuer = String(attestation.oidc_issuer || '').trim();
      const digest = String(attestation.cosign_bundle_digest || attestation.bundle_sha256 || '').trim();
      return Boolean(issuer) && Boolean(digest);
    }
    const tier = String(attestation.attestation_tier || attestation.tier || '').trim();
    const live = attestation.live === true;
    const issuer = String(attestation.oidc_issuer || '').trim();
    const digest = String(attestation.cosign_bundle_digest || '').trim();
    return tier === 'external_oidc_attested' && live && Boolean(issuer) && Boolean(digest);
  }

  function prestigeCopy(source) {
    return isTier2Attested(source) ? PRESTIGE_COPY : '';
  }

  function containsPrestigeCopy(text) {
    return PRESTIGE_RE.test(String(text || ''));
  }

  function assertHonestCopy(text, source) {
    if (containsPrestigeCopy(text) && !isTier2Attested(source)) {
      throw new Error('Verified Credential / 1% OPS requires a live Tier 2 OIDC/Cosign attestation.');
    }
    return true;
  }

  function sanitize(text, source) {
    const raw = String(text || '');
    if (!containsPrestigeCopy(raw) || isTier2Attested(source)) return raw;
    return raw.replace(PRESTIGE_RE, 'Self-Verified / Unattested');
  }

  return {
    PRESTIGE_COPY,
    verifiedTier2Records,
    isTier2Attested,
    prestigeCopy,
    containsPrestigeCopy,
    assertHonestCopy,
    sanitize
  };
})();
