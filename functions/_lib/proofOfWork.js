import { BADGES, ROOMS, rankForXp, getPublicDossierBadges } from './playbookCatalog.js';
import { capstoneHasContent, milestoneStatus, normalizeCapstone } from './capstone.js';

const FLAG_RE = /FLAG\{[^}]+\}/g;

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function solvedSet(state) {
  return asObject(state.solvedQuestions);
}

export function roomProgress(room, state) {
  const solved = solvedSet(state);
  const total = room.questionIds.length;
  const solvedCount = room.questionIds.filter((id) => solved[id]).length;
  return {
    solved: solvedCount,
    total,
    complete: total > 0 && solvedCount === total
  };
}

export function summarizeProgress(state, extras = {}) {
  const safe = asObject(state);
  const xp = Number(safe.xp) || 0;
  const rank = rankForXp(xp);
  const badges = asObject(safe.unlockedBadges);
  const rooms = ROOMS.map((room) => {
    const progress = roomProgress(room, safe);
    const completedAt = progress.complete
      ? badges[room.badgeId] || extras.progressUpdatedAt || null
      : null;
    return {
      id: room.id,
      code: room.code,
      title: room.title,
      file: room.file,
      pillar: room.pillar,
      drill: room.drill,
      skills: room.skills,
      solved: progress.solved,
      total: progress.total,
      complete: progress.complete,
      completedAt,
      flag: progress.complete ? 'verified' : 'incomplete'
    };
  });

  return {
    operator: extras.displayName || 'Operator',
    githubLogin: extras.githubLogin || null,
    rank: rank.name,
    xp,
    badges: getPublicDossierBadges(Object.keys(badges), BADGES).map((badge) => ({
      id: badge.id,
      name: badge.name,
      unlockedAt: badges[badge.id]
    })),
    rooms,
    completedRooms: rooms.filter((room) => room.complete).length,
    totalRooms: rooms.length,
    source: 'https://spaceeggz.com/',
    generatedAt: extras.generatedAt || new Date().toISOString()
  };
}

function stripFlags(text) {
  return String(text || '').replace(FLAG_RE, '[flag withheld]');
}

export function renderRoomMarkdown(roomSummary) {
  const lines = [
    `# ${roomSummary.code}: ${roomSummary.title}`,
    '',
    `- **Status:** ${roomSummary.complete ? 'Complete' : 'Incomplete'}`,
    `- **Pillar:** ${roomSummary.pillar}`,
    `- **Drill:** ${roomSummary.drill}`,
    `- **Tasks completed (self-reported):** ${roomSummary.solved}/${roomSummary.total}`,
    `- **Completed at:** ${roomSummary.completedAt || 'n/a'}`,
    `- **Lab flag:** ${roomSummary.complete ? 'completed (self-reported)' : 'not yet completed'}`,
    '',
    '## Skills demonstrated',
    '',
    ...roomSummary.skills.map((skill) => `- ${skill}`),
    '',
    '## About this record',
    '',
    'This record was generated from AgentBox cloud progress on [spaceeggz.com](https://spaceeggz.com/).',
    'Raw lab flag answers are omitted so the portfolio does not spoil the rooms.',
    ''
  ];
  return stripFlags(lines.join('\n'));
}

function featuredCapstoneBlock(capstone, generatedAt) {
  if (!capstoneHasContent(capstone)) return [];
  const data = normalizeCapstone(capstone);
  const status = milestoneStatus(data);
  const demo = data.milestones.caseStudy.demoUrl;
  const milestoneLines = status.milestones.map((item, idx) => {
    const mark = item.complete ? 'Complete' : 'In progress';
    return `- Milestone ${idx + 1} — ${item.title}: **${mark}**`;
  });
  return [
    '## Featured Capstone Project',
    '',
    `**${data.charter.title || 'Untitled Capstone'}**`,
    '',
    `- **Problem:** ${data.charter.problem || 'Still drafting the real-world problem.'}`,
    `- **Who it helps:** ${data.charter.targetUser || 'Target user still being defined.'}`,
    `- **Hard safety rule:** ${data.charter.safetyRule || 'Human approval boundary still being written.'}`,
    `- **Milestone status:** ${status.completed}/${status.total} complete`,
    demo ? `- **Demo:** ${demo}` : '- **Demo:** not published yet',
    `- **Updated:** ${generatedAt}`,
    '',
    '### Capstone milestones',
    '',
    ...milestoneLines,
    '',
    'Read the full case study in [`capstone/`](./capstone/).',
    ''
  ];
}

export function renderReadme(summary, capstone = null) {
  const badgeLines = summary.badges.length
    ? summary.badges.map((badge) => `- **${badge.name}** — unlocked ${badge.unlockedAt}`)
    : ['- None yet'];

  const roomRows = [
    '| Room | Title | Status | Tasks | Completed |',
    '| --- | --- | --- | --- | --- |',
    ...summary.rooms.map((room) => {
      const status = room.complete ? 'Complete' : 'In progress';
      return `| ${room.code} | ${room.title} | ${status} | ${room.solved}/${room.total} | ${room.completedAt || '—'} |`;
    })
  ];

  const lines = [
    `# AgentBox Proof of Work`,
    '',
    `Operator **${summary.operator}**${summary.githubLogin ? ` (@${summary.githubLogin})` : ''}`,
    '',
    `- **Rank:** ${summary.rank}`,
    `- **XP:** ${summary.xp}`,
    `- **Rooms complete:** ${summary.completedRooms}/${summary.totalRooms}`,
    `- **Generated:** ${summary.generatedAt}`,
    '',
    ...featuredCapstoneBlock(capstone, summary.generatedAt),
    '## Badges',
    '',
    ...badgeLines,
    '',
    '## Room completion',
    '',
    ...roomRows,
    '',
    '## About this record',
    '',
    'This portfolio is synced from [spaceeggz.com](https://spaceeggz.com/) AgentBox cloud progress.',
    'Completion is self-reported by the learner’s browser and is not independently verified.',
    ''
  ];
  return stripFlags(lines.join('\n'));
}

export function renderProgressJson(summary, capstone = null) {
  const payload = {
    operator: summary.operator,
    githubLogin: summary.githubLogin,
    rank: summary.rank,
    xp: summary.xp,
    badges: summary.badges,
    rooms: summary.rooms.map((room) => ({
      id: room.id,
      code: room.code,
      title: room.title,
      complete: room.complete,
      solved: room.solved,
      total: room.total,
      completedAt: room.completedAt,
      flag: room.flag,
      skills: room.skills
    })),
    completedRooms: summary.completedRooms,
    totalRooms: summary.totalRooms,
    source: summary.source,
    generatedAt: summary.generatedAt
  };
  if (capstoneHasContent(capstone)) {
    const data = normalizeCapstone(capstone);
    const status = milestoneStatus(data);
    payload.capstone = {
      title: data.charter.title,
      domain: data.charter.domain,
      problem: data.charter.problem,
      targetUser: data.charter.targetUser,
      safetyRule: data.charter.safetyRule,
      demoUrl: data.milestones.caseStudy.demoUrl || null,
      started: true,
      completedMilestones: status.completed,
      totalMilestones: status.total,
      milestones: status.milestones
    };
  }
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function datedHeader(title, generatedAt) {
  return [`# ${title}`, '', `- **Generated:** ${generatedAt}`, ''];
}

export function renderCapstoneFiles(capstone, extras = {}) {
  const data = normalizeCapstone(capstone);
  const generatedAt = extras.generatedAt || new Date().toISOString();
  const status = milestoneStatus(data);
  const files = {
    'capstone/README.md': stripFlags([
      ...datedHeader('Capstone Project', generatedAt),
      `**${data.charter.title || 'Untitled Capstone'}**`,
      '',
      data.charter.problem || 'The learner is still drafting the real-world problem.',
      '',
      `- **Domain:** ${data.charter.domain || 'n/a'}`,
      `- **Who it helps:** ${data.charter.targetUser || 'n/a'}`,
      `- **Success criteria:** ${data.charter.successCriteria || 'n/a'}`,
      `- **Hard safety rule:** ${data.charter.safetyRule || 'n/a'}`,
      `- **Milestones complete:** ${status.completed}/${status.total}`,
      data.milestones.caseStudy.demoUrl ? `- **Demo:** ${data.milestones.caseStudy.demoUrl}` : '- **Demo:** not published yet',
      '',
      '## Files',
      '',
      '- [01 Charter](./01-charter.md)',
      '- [02 Tools & Harness](./02-tools-harness.md)',
      '- [03 Guardrails & Eval Suite](./03-guardrails-evals.md)',
      '- [04 Failure-Mode Postmortem](./04-postmortem.md)',
      '- [05 Live Demo & Case Study](./05-case-study.md)',
      ''
    ].join('\n')),
    'capstone/01-charter.md': stripFlags([
      ...datedHeader('Milestone 1 — Capstone Charter', generatedAt),
      `- **Project title:** ${data.charter.title || 'n/a'}`,
      `- **Domain / industry:** ${data.charter.domain || 'n/a'}`,
      '',
      '## The real problem',
      '',
      data.charter.problem || '_Still drafting._',
      '',
      '## Who it helps',
      '',
      data.charter.targetUser || '_Still drafting._',
      '',
      '## Success criteria',
      '',
      data.charter.successCriteria || '_Still drafting._',
      '',
      '## Hard safety rule',
      '',
      data.charter.safetyRule || '_Still drafting._',
      ''
    ].join('\n')),
    'capstone/02-tools-harness.md': stripFlags([
      ...datedHeader('Milestone 2 — Tools & Harness Design', generatedAt),
      '## Inputs',
      '',
      data.milestones.toolsHarness.inputs || '_Still drafting._',
      '',
      '## Tools and data sources',
      '',
      data.milestones.toolsHarness.tools || '_Still drafting._',
      '',
      '## Where human approval sits',
      '',
      data.milestones.toolsHarness.approval || '_Still drafting._',
      ''
    ].join('\n')),
    'capstone/03-guardrails-evals.md': stripFlags([
      ...datedHeader('Milestone 3 — Guardrails & Eval Suite', generatedAt),
      '## Test cases',
      '',
      data.milestones.guardrails.testCases || '_Still drafting._',
      '',
      '## Edge cases',
      '',
      data.milestones.guardrails.edgeCases || '_Still drafting._',
      '',
      '## How accuracy and safety are measured',
      '',
      data.milestones.guardrails.measurement || '_Still drafting._',
      ''
    ].join('\n')),
    'capstone/04-postmortem.md': stripFlags([
      ...datedHeader('Milestone 4 — Failure-Mode Postmortem', generatedAt),
      '## What broke in testing',
      '',
      data.milestones.postmortem.whatBroke || '_Still drafting._',
      '',
      '## How it was fixed',
      '',
      data.milestones.postmortem.howFixed || '_Still drafting._',
      ''
    ].join('\n')),
    'capstone/05-case-study.md': stripFlags([
      ...datedHeader('Milestone 5 — Live Demo & Case Study', generatedAt),
      data.milestones.caseStudy.demoUrl ? `- **Demo / repo URL:** ${data.milestones.caseStudy.demoUrl}` : '- **Demo / repo URL:** not published yet',
      '',
      '## Final architecture summary',
      '',
      data.milestones.caseStudy.architecture || '_Still drafting._',
      '',
      '## Lessons learned',
      '',
      data.milestones.caseStudy.lessons || '_Still drafting._',
      ''
    ].join('\n'))
  };
  return files;
}

export function generateProofOfWorkFiles(state, extras = {}) {
  const summary = summarizeProgress(state, extras);
  const capstone = extras.capstone || null;
  const files = {
    'README.md': renderReadme(summary, capstone),
    'progress.json': renderProgressJson(summary, capstone)
  };
  for (const room of summary.rooms) {
    if (room.complete) files[room.file] = renderRoomMarkdown(room);
  }
  if (capstoneHasContent(capstone)) {
    Object.assign(files, renderCapstoneFiles(capstone, extras));
  }
  for (const [path, content] of Object.entries(files)) {
    if (/FLAG\{[^}]+\}/.test(content)) {
      throw new Error(`Proof-of-work file ${path} leaked a flag answer`);
    }
  }
  return { summary, files };
}
