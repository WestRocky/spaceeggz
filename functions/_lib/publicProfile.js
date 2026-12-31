import {
  BUILDER_CI_QUESTION_IDS,
  changedFilesNoteFromDetail,
  completionRecordsFromSolves,
  loadGateDetails,
  loadVerifiedSolves
} from './completionRecords.js';
import { verifySignedReceipt } from './verifyArtifact.js';

const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

export function normalizeHandle(value) {
  const handle = String(value || '').trim().toLowerCase();
  return HANDLE_RE.test(handle) ? handle : '';
}

export function normalizeDisplayName(value) {
  const name = String(value || '').trim();
  if (!name) return '';
  if (name.length > 40) return '';
  if (/@/.test(name)) return '';
  return name;
}

export async function loadPublicProfileGate(db, handle) {
  const normalized = normalizeHandle(handle);
  if (!normalized) return null;
  const row = await db.prepare(
    'SELECT handle, published, allow_index FROM public_profiles WHERE handle = ?'
  ).bind(normalized).first();
  if (!row || row.published !== 1) return null;
  return {
    handle: row.handle,
    allowIndex: row.allow_index === 1
  };
}

export async function loadPublicProfile(db, handle, env = {}) {
  const normalized = normalizeHandle(handle);
  if (!normalized) return null;
  const row = await db.prepare(
    'SELECT user_id, handle, display_name, published, allow_index FROM public_profiles WHERE handle = ? AND published = 1'
  ).bind(normalized).first();
  if (!row) return null;
  const solved = await loadVerifiedSolves(db, row.user_id);
  const loaded = await loadGateDetails(db, row.user_id);
  const records = completionRecordsFromSolves(solved, {
    capstoneDetail: loaded.details['capstone-ci'] != null ? loaded.details['capstone-ci'] : null,
    gateDetails: loaded.details,
    detailColumnPresent: loaded.columnPresent
  });
  const completions = [];
  const labels = {
    'bld01-lab': 'BUILDER-01 lab verified',
    'bld02-lab': 'BUILDER-02 lab verified',
    'bld03-lab': 'BUILDER-03 lab verified',
    'bld03-ci': 'BUILDER-03 practice CI verified',
    'bld04-lab': 'BUILDER-04 lab verified',
    'bld04-ci': 'BUILDER-04 practice CI verified',
    'bld05-lab': 'BUILDER-05 lab verified',
    'bld05-ci': 'BUILDER-05 practice CI verified',
    'bld06-lab': 'BUILDER-06 lab verified',
    'bld06-ci': 'BUILDER-06 practice CI verified',
    'bld07-lab': 'BUILDER-07 lab verified',
    'bld07-ci': 'BUILDER-07 practice CI verified',
    'bld08-lab': 'BUILDER-08 lab verified',
    'bld08-ci': 'BUILDER-08 practice CI verified',
    'bldlive-ci': 'BUILDER-LIVE optional extra verified',
    'capstone-ci': 'Capstone — verified build',
    'r00-t2-digest': 'ROOM-00 digest verified',
    'r01-t2-digest': 'ROOM-01 digest verified',
    'r02-t2-digest': 'ROOM-02 digest verified',
    'r03-t2-digest': 'ROOM-03 digest verified',
    'r04-t2-digest': 'ROOM-04 digest verified',
    'r05-t2-digest': 'ROOM-05 digest verified',
    'r06-t2-digest': 'ROOM-06 digest verified',
    'r07-t2-digest': 'ROOM-07 digest verified',
    'r08-t2-digest': 'ROOM-08 digest verified',
    'r09-t2-digest': 'ROOM-09 digest verified'
  };
  const ciIds = new Set([...BUILDER_CI_QUESTION_IDS, 'bldlive-ci', 'capstone-ci']);
  for (const [id, label] of Object.entries(labels)) {
    if (!solved[id]) continue;
    if (ciIds.has(id)) {
      const note = changedFilesNoteFromDetail(loaded.details[id], { columnPresent: loaded.columnPresent });
      completions.push({ id, label: `${label}. ${note}` });
    } else {
      completions.push({ id, label });
    }
  }
  for (const record of records.records) {
    const extra = record.prerequisiteNote ? ` ${record.prerequisiteNote}` : '';
    const changed = record.changedFilesNote ? ` ${record.changedFilesNote}` : '';
    completions.push({ id: record.id, label: `${record.title}. ${record.standing}. ${record.disclaimer}${extra}${changed}` });
  }
  const runs = [];
  const progressRow = await db.prepare('SELECT state_json FROM progress WHERE user_id = ?').bind(row.user_id).first();
  try {
    const progress = progressRow ? JSON.parse(progressRow.state_json) : {};
    const artifacts = progress && progress.verifiedArtifacts && typeof progress.verifiedArtifacts === 'object'
      ? progress.verifiedArtifacts
      : {};
    for (const [roomId, item] of Object.entries(artifacts)) {
      const url = item && typeof item.workflowRunUrl === 'string' ? item.workflowRunUrl : (item && item.url);
      if (typeof url === 'string' && /^https:\/\/github\.com\//.test(url) && item.receipt) {
        const checked = await verifySignedReceipt(item.receipt, env && env.VERIFICATION_SIGNING_SECRET);
        if (checked && checked.ok) {
          runs.push({ roomId, url, label: `${roomId} verified GitHub run` });
        }
      }
    }
  } catch {
    // Ignore unreadable progress. Do not invent runs.
  }
  return {
    handle: row.handle,
    displayName: row.display_name || '',
    allowIndex: row.allow_index === 1,
    completions,
    runs
  };
}
