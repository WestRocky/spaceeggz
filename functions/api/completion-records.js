import { error, json } from '../_lib/http.js';
import { completionRecordsFromSolves, loadCapstoneDetail, loadVerifiedSolves } from '../_lib/completionRecords.js';
import { getUserFromRequest } from '../_lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return error('Database is not configured.', 500);
    const user = await getUserFromRequest(env.DB, request);
    if (!user) return json({ ok: true, signedIn: false, records: [], builderTrackComplete: false, securityTrackComplete: false, capstoneComplete: false });
    const solved = await loadVerifiedSolves(env.DB, user.id);
    const capstoneDetail = await loadCapstoneDetail(env.DB, user.id);
    return json({ ok: true, signedIn: true, ...completionRecordsFromSolves(solved, { capstoneDetail }) });
  } catch {
    return error('Unable to load completion records.', 500);
  }
}
