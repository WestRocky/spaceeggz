/**
 * Server-verified completion records. Never fabricates a completion.
 */

const BUILDER_REQUIRED = [
  'bld01-q1', 'bld01-q2', 'bld01-q3', 'bld01-lab',
  'bld02-q1', 'bld02-q2', 'bld02-q3', 'bld02-lab',
  'bld03-ci',
  'bld04-ci',
  'bld05-ci',
  'bld06-ci',
  'bld07-ci',
  'bld08-ci'
];

const SECURITY_REQUIRED = [
  'r00-t1-audit', 'r00-t2-digest',
  'r01-t1-audit', 'r01-t2-digest',
  'r02-t1-audit', 'r02-t2-digest',
  'r03-t1-audit', 'r03-t2-digest',
  'r04-t1-audit', 'r04-t2-digest',
  'r05-t1-audit', 'r05-t2-digest',
  'r06-t1-audit', 'r06-t2-digest',
  'r07-t1-audit', 'r07-t2-digest',
  'r08-t1-audit', 'r08-t2-digest',
  'r09-t1-audit', 'r09-t2-digest'
];

function allPresent(required, solved) {
  return required.every((id) => solved && solved[id] === true);
}

export function completionRecordsFromSolves(solved) {
  const map = solved && typeof solved === 'object' ? solved : {};
  const builderComplete = allPresent(BUILDER_REQUIRED, map);
  const securityComplete = allPresent(SECURITY_REQUIRED, map);
  const capstoneComplete = map['capstone-ci'] === true;
  return {
    builderTrackComplete: builderComplete,
    securityTrackComplete: securityComplete,
    capstoneComplete,
    records: [
      builderComplete
        ? {
            id: 'builder-track',
            title: 'Builder Track — completed',
            standing: 'completion record, not a certification',
            disclaimer: 'Control Mapping Targets only — not a certification'
          }
        : null,
      securityComplete
        ? {
            id: 'security-track',
            title: 'Security track — completed',
            standing: 'completion record, not a certification',
            disclaimer: 'Control Mapping Targets only — not a certification'
          }
        : null,
      capstoneComplete
        ? {
            id: 'capstone-verified-build',
            title: 'Capstone — verified build',
            standing: 'completion record, not a certification',
            disclaimer: 'Control Mapping Targets only — not a certification'
          }
        : null
    ].filter(Boolean)
  };
}

export async function loadVerifiedSolves(db, userId) {
  const solved = {};
  if (!db || !userId) return solved;
  const rows = await db.prepare('SELECT question_id FROM gate_results WHERE user_id = ?').bind(userId).all();
  for (const row of rows.results || []) {
    if (row && row.question_id) solved[row.question_id] = true;
  }
  return solved;
}
