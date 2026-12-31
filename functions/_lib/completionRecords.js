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
export const CHANGED_FILES_UNRECORDED = 'Changed files not recorded';
export const CHANGED_FILES_LEGACY = 'Changed files not recorded (verified before this field existed).';
export const BUILDER_CI_QUESTION_IDS = Object.freeze([
  'bld03-ci', 'bld04-ci', 'bld05-ci', 'bld06-ci', 'bld07-ci', 'bld08-ci'
]);
export const BUILDER_CI_LESSON_LABELS = Object.freeze({
  'bld03-ci': 'BUILDER-03',
  'bld04-ci': 'BUILDER-04',
  'bld05-ci': 'BUILDER-05',
  'bld06-ci': 'BUILDER-06',
  'bld07-ci': 'BUILDER-07',
  'bld08-ci': 'BUILDER-08'
});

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

function safeChangedPath(value) {
  const path = String(value || '').trim();
  if (!path || path.length > 120) return '';
  if (path.includes('..') || path.startsWith('/') || path.includes('\\')) return '';
  if (!/^[A-Za-z0-9._/-]+$/.test(path)) return '';
  return path;
}

export function changedFilesNoteFromDetail(detail, { columnPresent = true } = {}) {
  if (!columnPresent) return CHANGED_FILES_UNRECORDED;
  if (detail == null || detail === '') return CHANGED_FILES_LEGACY;
  const parsed = parseCapstoneDetail(detail);
  if (!parsed) return CHANGED_FILES_UNRECORDED;
  const hasField = Object.prototype.hasOwnProperty.call(parsed, 'changedFiles')
    || Object.prototype.hasOwnProperty.call(parsed, 'changedFilesRecorded');
  if (!hasField) return CHANGED_FILES_LEGACY;
  if (parsed.changedFilesRecorded !== true) return CHANGED_FILES_UNRECORDED;
  if (!Array.isArray(parsed.changedFiles) || !parsed.changedFiles.length) {
    return CHANGED_FILES_UNRECORDED;
  }
  const files = [];
  for (const item of parsed.changedFiles) {
    const path = safeChangedPath(item);
    if (!path) return CHANGED_FILES_UNRECORDED;
    files.push(path);
  }
  return `Files changed from the starter: ${files.join(', ')}`;
}

export function builderChangedFilesNote(details, { columnPresent = true } = {}) {
  const map = details && typeof details === 'object' ? details : {};
  return BUILDER_CI_QUESTION_IDS.map((questionId) => {
    const label = BUILDER_CI_LESSON_LABELS[questionId] || questionId;
    const note = changedFilesNoteFromDetail(map[questionId], { columnPresent });
    return `${label}: ${note}`;
  }).join(' ');
}

export function completionRecordsFromSolves(solved, extras = {}) {
  const map = solved && typeof solved === 'object' ? solved : {};
  const builderComplete = allPresent(BUILDER_REQUIRED, map);
  const securityComplete = allPresent(SECURITY_REQUIRED, map);
  const capstoneComplete = map['capstone-ci'] === true;
  const extrasMap = extras && typeof extras === 'object' ? extras : {};
  const columnPresent = extrasMap.detailColumnPresent !== false;
  const gateDetails = extrasMap.gateDetails && typeof extrasMap.gateDetails === 'object'
    ? extrasMap.gateDetails
    : {};
  const capstoneDetail = extrasMap.capstoneDetail != null
    ? extrasMap.capstoneDetail
    : (gateDetails['capstone-ci'] != null ? gateDetails['capstone-ci'] : null);
  const prerequisiteNote = capstoneComplete
    ? prerequisiteNoteFromCapstoneDetail(capstoneDetail)
    : '';
  const builderChangedNote = builderComplete
    ? builderChangedFilesNote(gateDetails, { columnPresent })
    : '';
  const capstoneChangedNote = capstoneComplete
    ? changedFilesNoteFromDetail(capstoneDetail, { columnPresent })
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
            disclaimer: 'Control Mapping Targets only — not a certification',
            ...(builderChangedNote ? { changedFilesNote: builderChangedNote } : {})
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
            ...(prerequisiteNote ? { prerequisiteNote } : {}),
            ...(capstoneChangedNote ? { changedFilesNote: capstoneChangedNote } : {})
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

export async function loadGateDetails(db, userId) {
  const details = {};
  if (!db || !userId) return { columnPresent: false, details };
  const columnPresent = await gateResultsHaveDetailColumn(db);
  if (!columnPresent) return { columnPresent: false, details };
  const ids = [...BUILDER_CI_QUESTION_IDS, 'capstone-ci'];
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await db.prepare(
    `SELECT question_id, detail FROM gate_results WHERE user_id = ? AND question_id IN (${placeholders})`
  ).bind(userId, ...ids).all();
  for (const row of rows.results || []) {
    if (row && row.question_id) details[row.question_id] = row.detail != null ? row.detail : null;
  }
  return { columnPresent: true, details };
}
