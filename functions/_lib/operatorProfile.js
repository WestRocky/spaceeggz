import { loadCapstone } from './capstone.js';
import { loadAttestedV2RunsForOperator } from './tier2Runs.js';
import { rankForXp, ROOMS, isCatalogQuestionSolved } from './playbookCatalog.js';
import { verifySignedReceipt } from './verifyArtifact.js';
import {
  credentialStanding,
  loadTier2Attestations,
  tier2DossierAttestation
} from './attestation.js';

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function safeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
  } catch {
    return '';
  }
  return '';
}

function safeEmail(value) {
  const email = String(value || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}

function githubHandle(value) {
  const login = String(value || '').trim().replace(/^@/, '');
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(login) ? login : '';
}

function completedRoomCount(progress) {
  const solved = asObject(progress.solvedQuestions);
  return ROOMS.filter((room) => room.questionIds.every((id) => isCatalogQuestionSolved(id, solved))).length;
}

async function verifiedArtifacts(progress, env) {
  const source = asObject(progress.verifiedArtifacts);
  const rows = [];
  for (const room of ROOMS) {
    const item = asObject(source[room.id]);
    const url = safeHttpUrl(item.url);
    if (!url) continue;
    const checked = await verifySignedReceipt(item.receipt, env?.VERIFICATION_SIGNING_SECRET);
    if (!checked.ok) {
      rows.push({
        roomId: room.code,
        type: String(item.type || 'workflow'),
        url,
        repoUrl: safeHttpUrl(item.repoUrl),
        workflowRunUrl: safeHttpUrl(item.workflowRunUrl || item.url),
        commitSha: String(item.commitSha || ''),
        status: 'UNVERIFIED / SELF-REPORTED',
        verifiedAt: item.verifiedAt || null
      });
      continue;
    }
    const payload = checked.payload;
    rows.push({
      roomId: room.code,
      type: 'workflow',
      url: `https://github.com/${payload.owner}/${payload.repo}/actions/runs/${payload.run_id}`,
      repoUrl: `https://github.com/${payload.owner}/${payload.repo}`,
      workflowRunUrl: `https://github.com/${payload.owner}/${payload.repo}/actions/runs/${payload.run_id}`,
      commitSha: payload.head_sha,
      owner: payload.owner,
      repo: payload.repo,
      runId: payload.run_id,
      status: 'VERIFIED (CI + SHA)',
      verifiedAt: payload.verified_at,
      receipt: item.receipt
    });
  }
  return rows;
}

export async function findUserByHandle(db, handle) {
  const raw = String(handle || '').trim();
  if (!raw) return null;
  const lowered = raw.toLowerCase();
  const slug = slugify(raw);

  const byGithub = await db
    .prepare(
      `SELECT users.id, users.display_name, github_connections.github_login
       FROM github_connections
       JOIN users ON users.id = github_connections.user_id
       WHERE LOWER(github_connections.github_login) = ?`
    )
    .bind(lowered)
    .first();
  if (byGithub) return byGithub;

  const byName = await db
    .prepare(
      `SELECT users.id, users.display_name, github_connections.github_login
       FROM users
       LEFT JOIN github_connections ON github_connections.user_id = users.id
       WHERE LOWER(users.display_name) = ?`
    )
    .bind(lowered)
    .first();
  if (byName) return byName;

  const candidates = await db
    .prepare(
      `SELECT users.id, users.display_name, github_connections.github_login
       FROM users
       LEFT JOIN github_connections ON github_connections.user_id = users.id`
    )
    .all();
  const matches = (candidates.results || []).filter((row) => slugify(row.display_name) === slug);
  return matches.length === 1 ? matches[0] : null;
}

export async function loadPublicOperatorProfile(db, userRow, env = {}) {
  const progressRow = await db
    .prepare('SELECT state_json FROM progress WHERE user_id = ?')
    .bind(userRow.id)
    .first();
  let progress = {};
  try {
    progress = progressRow ? JSON.parse(progressRow.state_json) : {};
  } catch {
    progress = {};
  }

  const loaded = await loadCapstone(db, userRow.id);
  const capstone = loaded.capstone || {};
  const profile = asObject(capstone.profile);
  const evals = asObject(capstone.evals);
  const artifacts = await verifiedArtifacts(progress, env);
  const verifiedCount = artifacts.filter((row) => row.status === 'VERIFIED (CI + SHA)').length;
  const github = githubHandle(profile.githubHandle || userRow.github_login);
  const rank = rankForXp(progress.xp);
  const [legacyTier2Attestations, attestedV2Runs] = await Promise.all([
    loadTier2Attestations(db, {
      userId: userRow.id,
      githubLogin: github || userRow.github_login || ''
    }),
    loadAttestedV2RunsForOperator(db, {
      userId: userRow.id,
      githubLogin: github || userRow.github_login || ''
    })
  ]);
  const tier2Attestations = [...attestedV2Runs, ...legacyTier2Attestations];
  const standing = credentialStanding({
    tier2Attestations,
    tier1Verified: verifiedCount > 0
  });

  return {
    handle: github || slugify(userRow.display_name) || userRow.display_name,
    operatorName: String(profile.operatorName || userRow.display_name || 'Operator'),
    githubHandle: github,
    rank: verifiedCount ? rank.name : 'Unverified',
    practiceRank: rank.name,
    practiceXp: Number(progress.xp) || 0,
    verifiedRooms: verifiedCount,
    totalRooms: ROOMS.length,
    completedRooms: completedRoomCount(progress),
    capstone: {
      title: capstone.charter?.title || '',
      domain: capstone.charter?.domain || '',
      problem: capstone.charter?.problem || '',
      targetUser: capstone.charter?.targetUser || '',
      successCriteria: capstone.charter?.successCriteria || '',
      safetyRule: capstone.charter?.safetyRule || '',
      architecture: capstone.milestones?.caseStudy?.architecture || '',
      lessons: capstone.milestones?.caseStudy?.lessons || '',
      postmortem: [capstone.milestones?.postmortem?.whatBroke, capstone.milestones?.postmortem?.howFixed]
        .filter(Boolean)
        .join('\n'),
      repoUrl: safeHttpUrl(profile.repoUrl || capstone.milestones?.caseStudy?.demoUrl),
      liveDemoUrl: safeHttpUrl(profile.liveDemoUrl)
    },
    artifacts,
    tier2Attestations,
    credentialStanding: standing.label,
    attestation: tier2DossierAttestation(tier2Attestations),
    evals: {
      evidenceUrl: String(evals.evidenceUrl || ''),
      evalJsonUrl: String(evals.evalJsonUrl || ''),
      junitXmlUrl: String(evals.junitXmlUrl || ''),
      baseline: asObject(evals.baseline),
      hardened: asObject(evals.hardened),
      target: asObject(evals.target)
    },
    contact: {
      github: github ? `https://github.com/${github}` : '',
      linkedin: safeHttpUrl(profile.linkedinUrl),
      email: safeEmail(profile.contactEmail)
    }
  };
}
