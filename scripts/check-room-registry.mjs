/**
 * CI check for the canonical room registry.
 *
 *   node check-room-registry.mjs
 *   node check-room-registry.mjs /path/to/spaceeggz
 *
 * With a repo root, also fails if a forbidden title appears in the
 * learner-facing data files next to the wrong room code, if a beginner
 * room is missing from playbook content, or if a surface invents a
 * second syllabus.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  rooms,
  tracks,
  forbiddenTitles,
  assertRegistry,
  project,
  ciRooms,
  workflowSnippet
} from "../public/js/data/rooms.config.js";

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
  if (room.track === "beginner" || room.track === "builder") {
    const matrix = project(room, "ci-matrix");
    if (matrix.attested !== false) {
      throw new Error(`${room.id} CI matrix must stay unattested`);
    }
    if (room.id === "builder-03") {
      if (matrix.testFile !== "tests/test_agent_evals.py") {
        throw new Error("builder-03 CI matrix must keep tests/test_agent_evals.py");
      }
    } else if (["builder-04", "builder-05", "builder-06", "builder-07", "builder-08"].includes(room.id)) {
      if (!matrix.testFile) {
        throw new Error(`${room.id} practice CI matrix must name a test file`);
      }
    } else if (matrix.testFile) {
      throw new Error(`${room.id} CI matrix must stay unattested with no test file`);
    }
  }
}

const trackIds = tracks.map((track) => track.id).join(",");
if (trackIds !== "beginner,builder,intermediate,mastery") {
  throw new Error(`unexpected track order: ${trackIds}`);
}

const repoRoot = process.argv[2];
if (repoRoot) {
  const playbookRel = "public/js/data/playbookData.js";
  const scanned = [
    playbookRel,
    "public/js/data/powBlueprints.js",
    "public/js/studyBot.js",
    "public/js/operatorProfile.js",
    "public/js/app.js",
    "public/js/components/attackBox.js",
    "public/js/powBlueprint.js",
    "public/js/capstone.js",
    "public/llms.txt",
    "public/index.html"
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
      if (!playbook.includes(`id: '${room.id}'`) && !playbook.includes(`"id": "${room.id}"`) && !playbook.includes(`id: "${room.id}"`)) {
        problems.push(`${playbookRel} is missing room content for ${room.id}`);
      }
    }
  }

  const registryConsumers = [
    "public/js/app.js",
    "public/js/components/attackBox.js",
    "public/js/studyBot.js",
    "public/js/roomIdentity.js"
  ];
  for (const rel of registryConsumers) {
    const abs = resolve(repoRoot, rel);
    if (!existsSync(abs)) {
      problems.push(`missing ${rel}`);
      continue;
    }
    const text = readFileSync(abs, "utf8");
    if (!text.includes("ROOM_REGISTRY") && !text.includes("roomProject") && !text.includes("roomsForTrack")) {
      problems.push(`${rel} does not read AgentBox.ROOM_REGISTRY`);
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

  const beginnerInventedCi = [
    "BEGINNER-01-VERIFIED",
    "BEGINNER-02-VERIFIED",
    "BEGINNER-03-VERIFIED",
    "tests/test_beginner",
    "beginner Cosign",
    "CI-Verified Beginner"
  ];
  for (const rel of scanned) {
    const abs = resolve(repoRoot, rel);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, "utf8");
    for (const phrase of beginnerInventedCi) {
      if (text.includes(phrase)) {
        problems.push(`${rel} invents beginner attestation copy: ${phrase}`);
      }
    }
  }

  const driftSurfaces = [
    "public/js/data/playbookData.js",
    "public/js/data/powBlueprints.js",
    "public/js/studyBot.js",
    "public/js/operatorProfile.js",
    "public/js/app.js",
    "public/llms.txt"
  ];
  for (const room of ciRooms()) {
    const snippet = workflowSnippet(room);
    if (snippet.includes("actions/checkout@v") || snippet.includes("tests/test_eval_harness.py") && room.id === "room-06") {
      problems.push(`${room.id} generated workflow drifted from the registry contract`);
    }
    for (const rel of driftSurfaces) {
      const abs = resolve(repoRoot, rel);
      if (!existsSync(abs)) continue;
      const text = readFileSync(abs, "utf8");
      if (room.id === "room-06" && rel.includes("playbookData") && (text.includes(".github/workflows/agent-evals.yml") || text.includes("actions/checkout@v4"))) {
        problems.push(`${rel} still publishes the contradicted ROOM-06 workflow`);
      }
      if (room.id === "room-06" && rel.endsWith("app.js") && text.includes("download = 'agent-evals.yml'")) {
        problems.push(`${rel} still downloads agent-evals.yml for ROOM-06`);
      }
      if (room.id === "room-09" && text.includes("tests/test_reliability_hardening.py") && !/Historical|historical/.test(text)) {
        problems.push(`${rel} cites tests/test_reliability_hardening.py without labeling it as a historical run`);
      }
    }
  }

  if (problems.length) {
    throw new Error(`Surface drift:\n- ${problems.join("\n- ")}`);
  }
}

const attested = ciRooms();
console.log(`registry ok: ${rooms.length} rooms`);
console.log(`tracks: ${tracks.map((track) => `${track.id}=${rooms.filter((room) => room.track === track.id).length}`).join(" ")}`);
console.log(`ci-attested rooms: ${attested.length}`);
for (const room of rooms) {
  const testFile = room.ci && room.ci.testFile ? room.ci.testFile : "no CI test file";
  console.log(`${room.code}\t${room.track}\t${room.title}\t${testFile}`);
}
