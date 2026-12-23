import { BADGES, ROOMS, rankForXp } from './playbookCatalog.js';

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
    badges: BADGES.filter((badge) => badges[badge.id]).map((badge) => ({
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
  return String(text || '').replace(FLAG_RE, '[flag verified]');
}

export function renderRoomMarkdown(roomSummary) {
  const lines = [
    `# ${roomSummary.code}: ${roomSummary.title}`,
    '',
    `- **Status:** ${roomSummary.complete ? 'Complete' : 'Incomplete'}`,
    `- **Pillar:** ${roomSummary.pillar}`,
    `- **Drill:** ${roomSummary.drill}`,
    `- **Tasks verified:** ${roomSummary.solved}/${roomSummary.total}`,
    `- **Completed at:** ${roomSummary.completedAt || 'n/a'}`,
    `- **Lab flag:** ${roomSummary.complete ? 'verified' : 'not yet verified'}`,
    '',
    '## Skills demonstrated',
    '',
    ...roomSummary.skills.map((skill) => `- ${skill}`),
    '',
    '## Verification',
    '',
    'This record was generated from AgentBox cloud progress on [spaceeggz.com](https://spaceeggz.com/).',
    'Raw lab flag answers are omitted so the portfolio does not spoil the rooms.',
    ''
  ];
  return stripFlags(lines.join('\n'));
}

export function renderReadme(summary) {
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
    '## Badges',
    '',
    ...badgeLines,
    '',
    '## Room completion',
    '',
    ...roomRows,
    '',
    '## Verification',
    '',
    'This portfolio is synced from [spaceeggz.com](https://spaceeggz.com/) AgentBox cloud progress.',
    'Each completed room file records skills demonstrated and marks lab flags as verified without publishing the answers.',
    ''
  ];
  return stripFlags(lines.join('\n'));
}

export function renderProgressJson(summary) {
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
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function generateProofOfWorkFiles(state, extras = {}) {
  const summary = summarizeProgress(state, extras);
  const files = {
    'README.md': renderReadme(summary),
    'progress.json': renderProgressJson(summary)
  };
  for (const room of summary.rooms) {
    if (room.complete) files[room.file] = renderRoomMarkdown(room);
  }
  for (const [path, content] of Object.entries(files)) {
    if (/FLAG\{[^}]+\}/.test(content)) {
      throw new Error(`Proof-of-work file ${path} leaked a flag answer`);
    }
  }
  return { summary, files };
}
