/**
 * CI check for the canonical room registry.
 *
 *   node check-room-registry.mjs
 *   node check-room-registry.mjs /path/to/spaceeggz
 *
 * With a repo root, also fails if a forbidden title appears in the
 * learner-facing data files next to the wrong room code.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { rooms, forbiddenTitles, assertRegistry, project } from "../public/js/data/rooms.config.js";

assertRegistry();

const surfaces = [
  "learning-path",
  "quicknav",
  "study-bot",
  "pow",
  "milestone",
  "portfolio-trace",
  "ci-matrix"
];

for (const room of rooms) {
  for (const surface of surfaces) {
    const row = project(room, surface);
    if (row.title !== room.title && !String(row.title).endsWith(room.title)) {
      throw new Error(`${surface} ${room.id} projected a different title: ${row.title}`);
    }
  }
}

const repoRoot = process.argv[2];
if (repoRoot) {
  const playbookRel = "public/js/data/playbookData.js";
  const scanned = [
    playbookRel,
    "public/js/data/powBlueprints.js",
    "public/js/studyBot.js",
    "public/js/operatorProfile.js"
  ];
  const problems = [];
  const playbookPath = resolve(repoRoot, playbookRel);
  if (!existsSync(playbookPath)) {
    problems.push(`missing ${playbookRel}`);
  } else {
    const playbook = readFileSync(playbookPath, "utf8");
    for (const room of rooms) {
      if (!playbook.includes(room.title)) {
        problems.push(`${playbookRel} is missing canonical title for ${room.code}: ${room.title}`);
      }
    }
  }
  for (const rel of scanned) {
    const abs = resolve(repoRoot, rel);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, "utf8");
    for (const [roomId, phrases] of Object.entries(forbiddenTitles)) {
      const room = rooms.find((item) => item.id === roomId);
      for (const phrase of phrases) {
        let from = 0;
        while (from < text.length) {
          const at = text.indexOf(phrase, from);
          if (at === -1) break;
          const window = text.slice(Math.max(0, at - 220), at + phrase.length + 80);
          if (window.includes(room.code) || window.includes(room.id)) {
            problems.push(`${rel} still pairs ${room.code} with forbidden title "${phrase}"`);
            break;
          }
          from = at + phrase.length;
        }
      }
    }
  }
  if (problems.length) {
    throw new Error(`Surface drift:\n- ${problems.join("\n- ")}`);
  }
}

console.log(`registry ok: ${rooms.length} rooms`);
for (const room of rooms) {
  console.log(`${room.code}\t${room.title}\t${room.ci.testFile}`);
}
