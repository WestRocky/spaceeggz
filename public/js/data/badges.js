/* ==========================================================================
   AGENTBOX // Badge visibility metadata + public dossier badge filter
   Adds category / requiresCiArtifact / publicVisible / excludeFromPublicDossier
   to the badge definitions in playbookData.js without changing badge ids,
   names, XP values, or local unlock behaviour.
   ========================================================================== */

(function (root) {
  root.AgentBox = root.AgentBox || {};

  // Room badges are awarded only from signed CI receipts (Store.maybeAwardVerifiedBadges).
  const ENGINEERING_CI_BADGES = new Set([
    'one-percent-doctrine',
    'inbox-shield',
    'clean-skill',
    'zero-trust-flow',
    'swarm-commander',
    'eval-scientist',
    'production-ops',
    'retrieval-scientist',
    'sandbox-warden',
    'reliability-lead',
    'playbook-master'
  ]);

  const BADGE_META = {
    'first-blood': { category: 'practice', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
    'first_blood': { category: 'practice', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
    'terminal-hacker': { category: 'easter_egg', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
    'quicknav_operator': { category: 'easter_egg', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true },
    'quicknav-operator': { category: 'easter_egg', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true }
  };

  function badgeMeta(id) {
    if (BADGE_META[id]) return { ...BADGE_META[id] };
    if (ENGINEERING_CI_BADGES.has(id)) {
      return { category: 'engineering', requiresCiArtifact: true, publicVisible: true, excludeFromPublicDossier: false };
    }
    return { category: 'practice', requiresCiArtifact: false, publicVisible: false, excludeFromPublicDossier: true };
  }

  function withBadgeMeta(badge) {
    return { ...badgeMeta(badge && badge.id), ...badge };
  }

  function getPublicDossierBadges(earnedIds, allBadges) {
    const earned = Array.isArray(earnedIds) ? earnedIds : Object.keys(earnedIds || {});
    return (allBadges || [])
      .map(withBadgeMeta)
      .filter(
        (b) => earned.includes(b.id) && b.publicVisible && b.category === 'engineering' && b.requiresCiArtifact && !b.excludeFromPublicDossier
      );
  }

  const data = root.AgentBox.DATA;
  if (data && Array.isArray(data.badges)) {
    data.badges = data.badges.map((badge) => ({ ...badgeMeta(badge.id), ...badge }));
  }

  root.AgentBox.Badges = { badgeMeta, withBadgeMeta, getPublicDossierBadges };
  root.AgentBox.getPublicDossierBadges = getPublicDossierBadges;
})(typeof window !== 'undefined' ? window : globalThis);
