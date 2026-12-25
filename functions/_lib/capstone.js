const FLAG_RE = /FLAG\{[^}]+\}/gi;
const MAX_JSON_CHARS = 80_000;

const CHARTER_LIMITS = {
  title: 80,
  domain: 80,
  problem: 500,
  targetUser: 200,
  successCriteria: 500,
  safetyRule: 300
};

const MILESTONE_LIMITS = {
  toolsHarness: { inputs: 1200, tools: 1200, approval: 800 },
  guardrails: { testCases: 1600, edgeCases: 1200, measurement: 800 },
  postmortem: { whatBroke: 1200, howFixed: 1200 },
  caseStudy: { demoUrl: 300, architecture: 1600, lessons: 1200 }
};

const PROFILE_LIMITS = {
  operatorName: 80,
  liveDemoUrl: 300,
  repoUrl: 300,
  githubHandle: 39,
  linkedinUrl: 300,
  contactEmail: 254
};

const EVAL_METRIC_KEYS = ['schemaPassRate', 'injectionResistance', 'costPerTask', 'p50Latency', 'p95Latency'];

export const EMPTY_CAPSTONE = {
  starterId: '',
  charter: {
    title: '',
    domain: '',
    problem: '',
    targetUser: '',
    successCriteria: '',
    safetyRule: ''
  },
  milestones: {
    toolsHarness: { inputs: '', tools: '', approval: '' },
    guardrails: { testCases: '', edgeCases: '', measurement: '' },
    postmortem: { whatBroke: '', howFixed: '' },
    caseStudy: { demoUrl: '', architecture: '', lessons: '' }
  },
  profile: {
    operatorName: '',
    liveDemoUrl: '',
    repoUrl: '',
    githubHandle: '',
    linkedinUrl: '',
    contactEmail: ''
  },
  evals: {
    evidenceUrl: '',
    evalJsonUrl: '',
    junitXmlUrl: '',
    baseline: { schemaPassRate: '', injectionResistance: '', costPerTask: '', p50Latency: '', p95Latency: '' },
    hardened: { schemaPassRate: '', injectionResistance: '', costPerTask: '', p50Latency: '', p95Latency: '' },
    target: { schemaPassRate: '95%', injectionResistance: '100%', costPerTask: '0.05', p50Latency: '1200', p95Latency: '5000' }
  }
};

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function clip(value, max) {
  return String(value || '').replace(FLAG_RE, '[flag withheld]').trim().slice(0, max);
}

function clipFields(source, limits) {
  const input = asObject(source);
  const out = {};
  for (const [key, max] of Object.entries(limits)) {
    out[key] = clip(input[key], max);
  }
  return out;
}

function looksLikeHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function looksLikeEmail(value) {
  if (!value) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizeEvals(raw) {
  const source = asObject(raw);
  const empty = emptyCapstone().evals;
  const out = {
    evidenceUrl: clip(source.evidenceUrl, 300),
    evalJsonUrl: clip(source.evalJsonUrl, 300),
    junitXmlUrl: clip(source.junitXmlUrl, 300)
  };
  for (const group of ['baseline', 'hardened', 'target']) {
    const incoming = asObject(source[group]);
    out[group] = {};
    for (const key of EVAL_METRIC_KEYS) {
      const fallback = empty[group][key];
      out[group][key] = incoming[key] != null && String(incoming[key]).trim()
        ? clip(incoming[key], 40)
        : (group === 'target' ? fallback : '');
    }
  }
  return out;
}

export function emptyCapstone() {
  return JSON.parse(JSON.stringify(EMPTY_CAPSTONE));
}

export function normalizeCapstone(raw) {
  const source = asObject(raw);
  const charter = clipFields(source.charter || source, CHARTER_LIMITS);
  const milestonesIn = asObject(source.milestones);
  const milestones = {
    toolsHarness: clipFields(milestonesIn.toolsHarness, MILESTONE_LIMITS.toolsHarness),
    guardrails: clipFields(milestonesIn.guardrails, MILESTONE_LIMITS.guardrails),
    postmortem: clipFields(milestonesIn.postmortem, MILESTONE_LIMITS.postmortem),
    caseStudy: clipFields(milestonesIn.caseStudy, MILESTONE_LIMITS.caseStudy)
  };
  return {
    starterId: clip(source.starterId, 40),
    charter,
    milestones,
    profile: clipFields(source.profile, PROFILE_LIMITS),
    evals: normalizeEvals(source.evals)
  };
}

export function capstoneHasContent(capstone) {
  const data = normalizeCapstone(capstone);
  const charterFilled = Object.values(data.charter).some(Boolean);
  const milestoneFilled = Object.values(data.milestones).some((group) =>
    Object.values(group).some(Boolean)
  );
  const profileFilled = Object.values(data.profile || {}).some(Boolean);
  return charterFilled || milestoneFilled || profileFilled || Boolean(data.starterId);
}

export function milestoneStatus(capstone) {
  const data = normalizeCapstone(capstone);
  const charterDone = Boolean(
    data.charter.title && data.charter.problem && data.charter.targetUser && data.charter.safetyRule
  );
  const toolsDone = Boolean(
    data.milestones.toolsHarness.inputs && data.milestones.toolsHarness.tools && data.milestones.toolsHarness.approval
  );
  const evalsDone = Boolean(
    data.milestones.guardrails.testCases && data.milestones.guardrails.measurement
  );
  const postmortemDone = Boolean(
    data.milestones.postmortem.whatBroke && data.milestones.postmortem.howFixed
  );
  const caseStudyDone = Boolean(
    data.milestones.caseStudy.architecture && data.milestones.caseStudy.lessons
  );
  const flags = [charterDone, toolsDone, evalsDone, postmortemDone, caseStudyDone];
  return {
    started: capstoneHasContent(data),
    completed: flags.filter(Boolean).length,
    total: flags.length,
    milestones: [
      { id: 'charter', title: 'Capstone Charter', complete: charterDone },
      { id: 'toolsHarness', title: 'Tools & Harness Design', complete: toolsDone },
      { id: 'guardrails', title: 'Guardrails & Eval Suite', complete: evalsDone },
      { id: 'postmortem', title: 'Failure-Mode Postmortem', complete: postmortemDone },
      { id: 'caseStudy', title: 'Live Demo & Case Study', complete: caseStudyDone }
    ]
  };
}

export function validateCapstone(raw) {
  if (raw == null) {
    return { ok: true, value: emptyCapstone() };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Capstone data must be a JSON object.' };
  }
  const value = normalizeCapstone(raw);
  if (!looksLikeHttpUrl(value.milestones.caseStudy.demoUrl)) {
    return { ok: false, error: 'Demo URL must start with http:// or https://.' };
  }
  if (!looksLikeHttpUrl(value.profile.liveDemoUrl) || !looksLikeHttpUrl(value.profile.repoUrl) || !looksLikeHttpUrl(value.profile.linkedinUrl)) {
    return { ok: false, error: 'Profile URLs must start with http:// or https://.' };
  }
  if (!looksLikeEmail(value.profile.contactEmail)) {
    return { ok: false, error: 'Contact email must be a valid email address.' };
  }
  const encoded = JSON.stringify(value);
  if (encoded.length > MAX_JSON_CHARS) {
    return { ok: false, error: 'Capstone payload is too large.' };
  }
  return { ok: true, value, encoded };
}

export function rowToCapstone(row) {
  if (!row) return null;
  let parsed = {};
  try {
    parsed = JSON.parse(row.data_json || '{}');
  } catch {
    parsed = {};
  }
  const value = normalizeCapstone({
    ...parsed,
    charter: {
      title: row.title || parsed.charter?.title || '',
      domain: row.domain || parsed.charter?.domain || '',
      problem: row.problem || parsed.charter?.problem || '',
      targetUser: row.target_user || parsed.charter?.targetUser || '',
      successCriteria: row.success_criteria || parsed.charter?.successCriteria || '',
      safetyRule: row.safety_rule || parsed.charter?.safetyRule || ''
    }
  });
  return value;
}

export async function loadCapstone(db, userId) {
  const row = await db
    .prepare(
      `SELECT title, domain, problem, target_user, success_criteria, safety_rule,
              data_json, started_at, updated_at
       FROM capstones WHERE user_id = ?`
    )
    .bind(userId)
    .first();
  if (!row) return { capstone: null, updatedAt: null, startedAt: null };
  return {
    capstone: rowToCapstone(row),
    updatedAt: row.updated_at,
    startedAt: row.started_at
  };
}

export async function saveCapstone(db, userId, capstone, now = new Date().toISOString()) {
  const checked = validateCapstone(capstone);
  if (!checked.ok) {
    throw Object.assign(new Error(checked.error), { status: 400 });
  }
  const value = checked.value;
  const existing = await db.prepare('SELECT started_at FROM capstones WHERE user_id = ?').bind(userId).first();
  const startedAt = existing?.started_at || (capstoneHasContent(value) ? now : null);
  await db
    .prepare(
      `INSERT INTO capstones (
         user_id, title, domain, problem, target_user, success_criteria, safety_rule,
         data_json, started_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         title = excluded.title,
         domain = excluded.domain,
         problem = excluded.problem,
         target_user = excluded.target_user,
         success_criteria = excluded.success_criteria,
         safety_rule = excluded.safety_rule,
         data_json = excluded.data_json,
         started_at = COALESCE(capstones.started_at, excluded.started_at),
         updated_at = excluded.updated_at`
    )
    .bind(
      userId,
      value.charter.title,
      value.charter.domain,
      value.charter.problem,
      value.charter.targetUser,
      value.charter.successCriteria,
      value.charter.safetyRule,
      checked.encoded,
      startedAt,
      now
    )
    .run();
  return { capstone: value, updatedAt: now, startedAt };
}
