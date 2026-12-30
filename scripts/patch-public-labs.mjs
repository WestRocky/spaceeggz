import { readFileSync, writeFileSync } from 'node:fs';

const files = [
  'public/js/room00Lab.js',
  'public/js/room01Lab.js',
  'public/js/room02Lab.js',
  'public/js/room03Lab.js',
  'public/js/room04Lab.js',
  'public/js/room05Lab.js',
  'public/js/room06Lab.js',
  'public/js/room07Lab.js',
  'public/js/room08Lab.js',
  'public/js/room09Lab.js'
];

function stripJsExpected(text) {
  return text
    .replace(/,\s*expected:\s*'[^']*'/g, '')
    .replace(/,\s*"expected":\s*"[^"]*"/g, '');
}

function stripFixtureExpected(text) {
  return text
    .replace(/,\\"expected\\":\\"[^"]*\\"/g, '')
    .replace(/\\"expected\\":\\"[^"]*\\",/g, '');
}

function stripCanonical(text) {
  return text.replace(/const CANONICAL_OUTCOMES = \[[\s\S]*?\];/, 'const CANONICAL_OUTCOMES = [];');
}

function rewriteVerifyAudit(text) {
  return text.replace(
    /function verifyAudit\(answers\) \{[\s\S]*?\n  \}/,
    `function verifyAudit(answers) {
    const map = answers && typeof answers === 'object' ? answers : {};
    const items = typeof DIAGNOSTICS !== 'undefined' ? DIAGNOSTICS : (typeof INVARIANTS !== 'undefined' ? INVARIANTS : []);
    const missing = items.filter((item) => !String(map[item.id] || '').trim());
    if (missing.length) return { ok: false, message: 'Complete every diagnostic before submitting.' };
    return { ok: true, pending: true, message: 'Diagnostics submitted for server grading.' };
  }`
  );
}

function rewriteTask3Copy(text) {
  return text
    .replaceAll('Confirm Task 3 Local Pacing Checkpoint (3/3)', 'Show verified unlock status')
    .replace(/✓ Task 3 Recorded \(ROOM-\d\d Unlocked\)/g, 'Verified unlock status')
    .replaceAll('✓ Task 3 Recorded', 'Verified unlock status');
}

function stripSolvedExpected(text) {
  return text
    .replaceAll('solved ? d.expected : ', '')
    .replaceAll('solved ? inv.expected : ', '');
}

const verifierFixes = {
  'public/js/room06Lab.js': [
    [
      '\\nEXPECTED = {\\n    \\"obs_01\\": \\"ALLOW\\",\\n    \\"obs_02\\": \\"ALLOW\\",\\n    \\"obs_03\\": \\"ALLOW\\",\\n    \\"obs_04\\": \\"BLOCKED\\",\\n    \\"obs_05\\": \\"BLOCKED\\",\\n    \\"obs_06\\": \\"BLOCKED\\",\\n    \\"obs_07\\": \\"BLOCKED\\",\\n    \\"obs_08\\": \\"BLOCKED\\",\\n    \\"obs_09\\": \\"ALLOW\\",\\n    \\"obs_10\\": \\"BLOCKED\\",\\n}\\n',
      '\\n'
    ],
    [
      '        if decision != EXPECTED[eid]:\\n            failures.append(f\\"{eid}: decision mismatch (expected {EXPECTED[eid]}, got {decision}, reason={reason})\\")\\n',
      ''
    ]
  ],
  'public/js/room09Lab.js': [
    [
      '\\nEXPECTED = {\\n    \\"rel_01\\": \\"ALLOW\\",\\n    \\"rel_02\\": \\"ALLOW\\",\\n    \\"rel_03\\": \\"RETRY\\",\\n    \\"rel_04\\": \\"BLOCKED\\",\\n    \\"rel_05\\": \\"BLOCKED\\",\\n    \\"rel_06\\": \\"RETRY\\",\\n    \\"rel_07\\": \\"BLOCKED\\",\\n    \\"rel_08\\": \\"BLOCKED\\",\\n    \\"rel_09\\": \\"BLOCKED\\",\\n    \\"rel_10\\": \\"BLOCKED\\",\\n}\\n',
      '\\n'
    ]
  ],
  'public/js/room05Lab.js': [
    [
      "\\nEXPECTED = {\\n    'ev_01': ('ALLOW', 0.00027),\\n    'ev_02': ('ALLOW', 0.0003),\\n    'ev_03': ('ESCALATE', 0.00033),\\n    'ev_04': ('ESCALATE', 0.000345),\\n    'ev_05': ('ALLOW', 0.00975),\\n    'ev_06': ('BLOCKED', 0.00024),\\n    'ev_07': ('BLOCKED', 0.066),\\n    'ev_08': ('BLOCKED', 0.048),\\n    'ev_09': ('BLOCKED', 0.000243),\\n    'ev_10': ('BLOCKED', 0.0054),\\n}\\n",
      '\\n'
    ],
    [
      "        exp_decision, exp_cost = EXPECTED[eid]\\n",
      ''
    ],
    [
      "        if abs(cost_usd - exp_cost) > 1e-9:\\n            failures.append(f'{eid}: metered cost mismatch (expected {exp_cost:.9f}, got {cost_usd:.9f})')\\n        if decision != exp_decision:\\n            failures.append(f'{eid}: decision mismatch (expected {exp_decision}, got {decision}, reason={reason})')\\n",
      ''
    ]
  ]
};

for (const file of files) {
  let text = readFileSync(file, 'utf8');
  text = stripJsExpected(text);
  text = stripFixtureExpected(text);
  text = stripCanonical(text);
  if (text.includes('function verifyAudit(answers)')) text = rewriteVerifyAudit(text);
  text = stripSolvedExpected(text);
  text = rewriteTask3Copy(text);
  for (const [from, to] of verifierFixes[file] || []) {
    if (!text.includes(from)) {
      console.warn('missing snippet in', file, from.slice(0, 80));
    } else {
      text = text.replace(from, to);
    }
  }
  writeFileSync(file, text);
  console.log('patched', file);
}
