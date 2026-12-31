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

export const CAPSTONE_RECOMMENDED_ROOMS = Object.freeze([
  { code: 'BUILDER-08', questionIds: Object.freeze(['bld08-ci']) },
  { code: 'ROOM-00', questionIds: Object.freeze(['r00-t1-audit', 'r00-t2-digest']) },
  { code: 'ROOM-01', questionIds: Object.freeze(['r01-t1-audit', 'r01-t2-digest']) },
  { code: 'ROOM-02', questionIds: Object.freeze(['r02-t1-audit', 'r02-t2-digest']) },
  { code: 'ROOM-03', questionIds: Object.freeze(['r03-t1-audit', 'r03-t2-digest']) },
  { code: 'ROOM-04', questionIds: Object.freeze(['r04-t1-audit', 'r04-t2-digest']) },
  { code: 'ROOM-05', questionIds: Object.freeze(['r05-t1-audit', 'r05-t2-digest']) },
  { code: 'ROOM-06', questionIds: Object.freeze(['r06-t1-audit', 'r06-t2-digest']) },
  { code: 'ROOM-07', questionIds: Object.freeze(['r07-t1-audit', 'r07-t2-digest']) },
  { code: 'ROOM-08', questionIds: Object.freeze(['r08-t1-audit', 'r08-t2-digest']) },
  { code: 'ROOM-09', questionIds: Object.freeze(['r09-t1-audit', 'r09-t2-digest']) }
]);

export const SIGNED_OUT_PREREQUISITE_NOTE = 'Prerequisite completion not checked (signed out).';
export const UNCHECKED_PREREQUISITE_NOTE = 'Prerequisite completion not checked.';

const detailColumnCache = new WeakMap();

export async function gateResultsHaveDetailColumn(db) {
  if (!db) return false;
  if (detailColumnCache.has(db)) return detailColumnCache.get(db);
  try {
    const rows = await db.prepare('PRAGMA table_info(gate_results)').all();
    const hasDetail = (rows.results || []).some((row) => row && row.name === 'detail');
    detailColumnCache.set(db, hasDetail);
    return hasDetail;
  } catch {
    return false;
  }
}

function allPresent(required, solved) {
  return required.every((id) => solved && solved[id] === true);
}

export function recommendedRoomsIncomplete(solved) {
  const map = solved && typeof solved === 'object' ? solved : {};
  return CAPSTONE_RECOMMENDED_ROOMS
    .filter((room) => !room.questionIds.every((id) => map[id] === true))
    .map((room) => room.code);
}

export function capstonePrerequisiteNote({ signedIn, incomplete } = {}) {
  if (!signedIn) return SIGNED_OUT_PREREQUISITE_NOTE;
  const missing = Array.isArray(incomplete)
    ? incomplete.map((code) => String(code || '').trim()).filter(Boolean)
    : [];
  if (!missing.length) return '';
  return `Verified build. Recommended rooms not yet completed at verification: ${missing.join(', ')}.`;
}

export function parseCapstoneDetail(detail) {
  if (detail == null || detail === '') return null;
  try {
    const parsed = typeof detail === 'string' ? JSON.parse(detail) : detail;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function prerequisiteNoteFromCapstoneDetail(detail) {
  const parsed = parseCapstoneDetail(detail);
  if (!parsed) return '';
  if (parsed.prerequisiteCheck === 'unchecked') return UNCHECKED_PREREQUISITE_NOTE;
  if (parsed.prerequisiteCheck !== 'checked') return '';
  return capstonePrerequisiteNote({
    signedIn: true,
    incomplete: parsed.recommendedIncomplete
  });
}

export function completionRecordsFromSolves(solved, extras = {}) {
  const map = solved && typeof solved === 'object' ? solved : {};
  const builderComplete = allPresent(BUILDER_REQUIRED, map);
  const securityComplete = allPresent(SECURITY_REQUIRED, map);
  const capstoneComplete = map['capstone-ci'] === true;
  const prerequisiteNote = capstoneComplete
    ? prerequisiteNoteFromCapstoneDetail(extras && extras.capstoneDetail)
    : '';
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
            disclaimer: 'Control Mapping Targets only — not a certification',
            ...(prerequisiteNote ? { prerequisiteNote } : {})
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

export async function loadCapstoneDetail(db, userId) {
  if (!db || !userId) return null;
  if (!(await gateResultsHaveDetailColumn(db))) return null;
  const row = await db.prepare(
    'SELECT detail FROM gate_results WHERE user_id = ? AND question_id = ?'
  ).bind(userId, 'capstone-ci').first();
  return row && row.detail != null ? row.detail : null;
}
