/**
 * Build-time prerender for the static SpaceEggz SPA.
 * Cloudflare Pages uploads `public/` as-is, so generated HTML is committed.
 *
 *   node scripts/prerender-routes.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import {
  curriculumHours,
  curriculumLabel,
  curriculumSplit,
  homepageSeo,
  glossaryTerms,
  gradingPlanFor,
  pageMeta,
  publicRoutes,
  rooms,
  roomsForTrack,
  scriptsForRoute,
  stylesForRoute,
  tracks
} from "../public/js/data/rooms.config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const publicRoot = resolve(root, "public");
const template = readFileSync(resolve(publicRoot, "index.html"), "utf8");
const hours = curriculumHours();
const lastmod = "2026-12-30";

function loadBrowserModule(rel) {
  const sandbox = { window: { AgentBox: {} }, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(resolve(root, rel), "utf8"), sandbox);
  return sandbox.window.AgentBox;
}

const playbook = loadBrowserModule("public/js/data/playbookData.js").DATA;
const beginnerLabs = loadBrowserModule("public/js/beginnerHandsOn.js").BeginnerHandsOn;
const builderLabs = loadBrowserModule("public/js/builderHandsOn.js").BuilderHandsOn;

function playbookRoom(id) {
  return ((playbook && playbook.rooms) || []).find((room) => room.id === id) || null;
}

function stripTags(html) {
  return String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function starterFor(room) {
  if (!room) return "";
  if (beginnerLabs && beginnerLabs.STARTERS && beginnerLabs.STARTERS[room.labId]) {
    return beginnerLabs.STARTERS[room.labId];
  }
  if (builderLabs && builderLabs.STARTERS && builderLabs.STARTERS[room.labId]) {
    return builderLabs.STARTERS[room.labId];
  }
  const labFile = room.id === "room-00"
    ? "public/js/room00Lab.js"
    : `public/js/${room.id.replace("-", "")}Lab.js`;
  try {
    const lab = loadBrowserModule(labFile);
    const key = room.id === "room-00" ? "Room00Lab" : `Room${room.id.slice(-2)}Lab`;
    const exported = lab[key] || {};
    const starter = exported.STARTER_PY || exported.STARTER_CONTENT || "";
    return Array.isArray(starter) ? starter.join("\n") : starter;
  } catch (_) {
    return "";
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const FAQS = [
  ["Who operates SpaceEggz?", "Space Eggz LLC (Colorado, USA) builds and operates spaceeggz.com, the public curriculum repositories, and the attestation model."],
  ["Is SpaceEggz free?", "Yes. The rooms on spaceeggz.com are free to use. GitHub and optional AI assistants have their own plans if you choose to use them."],
  ["What is Proof of Work?", "Proof of Work is a public GitHub Actions run, commit SHA, and inspectable artifacts. Local browser checkpoints are pacing tools, not hiring evidence."],
  ["Are beginner rooms CI-attested?", "No. BEGINNER-01 through BEGINNER-03 and BUILDER-01 through BUILDER-08 are server-graded practice with no Cosign signature. BUILDER-03 through BUILDER-08 also require a verified GitHub Actions run of the learner template. That practice gate is not hiring evidence, and ROOM-00 stays reachable without Builder completion."],
  ["Can I skip rooms?", "Read-only previews stay available. Submission and attestation stay sequential. The placement diagnostic recommends a starting point and does not unlock rooms."],
  ["Where is my progress saved?", "Guests keep progress in this browser. Signed-in progress also saves to the SpaceEggz cloud account."],
  ["How do I reset a password?", "Use Forgot password? in Sign In. If outbound email is not bound on this deployment, the form fails closed and you can email security@spaceeggz.com from the registered address."],
  ["What does SpaceEggz not claim yet?", "There is no third-party audit yet, no employer partners yet, and no verified graduate outcomes yet. Control Mapping Targets only — not a certification."]
];

function firstRoomFor(path) {
  const own = rooms.find((item) => item.routes.room === path || item.routes.pow === path);
  if (own) return own;
  if (path === "/beginner" || path.startsWith("/beginner/")) return roomsForTrack("beginner")[0];
  if (path === "/builder" || path.startsWith("/builder/")) return roomsForTrack("builder")[0];
  if (path === "/intermediate" || /^\/room\/0[0-3]/.test(path)) {
    const match = String(path).match(/^\/room\/0([0-3])/);
    if (match) return rooms.find((item) => item.id === `room-0${match[1]}`) || roomsForTrack("intermediate")[0];
    return roomsForTrack("intermediate")[0];
  }
  if (path === "/mastery" || /^\/room\/0[4-9]/.test(path)) {
    const match = String(path).match(/^\/room\/0([4-9])/);
    if (match) return rooms.find((item) => item.id === `room-0${match[1]}`) || roomsForTrack("mastery")[0];
    return roomsForTrack("mastery")[0];
  }
  if (path === "/placement") return roomsForTrack("beginner")[0];
  return roomsForTrack("beginner")[0];
}

function fallbackButton(path) {
  if (path === "/placement") {
    return `<p><a class="btn btn-primary" href="/placement">Open placement diagnostic →</a></p>`;
  }
  if (path === "/portfolio") {
    return `<p><a class="btn btn-primary" href="/portfolio">Open public portfolio settings →</a></p>`;
  }
  if (path === "/foundations") {
    return `<p><a class="btn btn-primary" href="/foundations">Open Foundations Primer →</a></p>`;
  }
  if (path === "/learning-path") {
    return `<p><a class="btn btn-primary" href="/learning-path">Open Learning Path →</a></p>`;
  }
  if (path === "/start-here") {
    return `<p><a class="btn btn-primary" href="/start-here">Open Start Here →</a></p>`;
  }
  const room = firstRoomFor(path);
  if (!room) return "";
  const href = room.routes.pow === path ? room.routes.pow : room.routes.room;
  return `<p><a class="btn btn-primary" href="${escapeHtml(href)}">Enter ${escapeHtml(room.code)} →</a></p>`;
}

function lessonBody(room) {
  const content = playbookRoom(room.id);
  const plan = gradingPlanFor(room);
  const tasks = ((content && content.tasks) || []).map((task, idx, list) => {
    const prompts = (task.questions || []).map((question) => `<li>${escapeHtml(stripTags(question.prompt || question.id))}</li>`).join("");
    const ciTask = plan && plan.ciGate && idx === list.length - 1;
    const label = plan ? (ciTask ? plan.ciLabel : plan.practiceLabel) : "";
    return `<li><strong>${escapeHtml(task.title)}</strong>${label ? ` <span class="tag ${ciTask ? "tag-cyan" : "tag-muted"}" data-task-grade-kind="${ciTask ? "ci" : "server"}">${escapeHtml(label)}</span>` : ""}${task.intel ? `<p>${escapeHtml(stripTags(task.intel))}</p>` : ""}${prompts ? `<ul>${prompts}</ul>` : ""}</li>`;
  }).join("");
  const starter = starterFor(room);
  const mockNote = room.track === "beginner" || room.track === "builder"
    ? `<p class="muted">The starter uses a deterministic mock model. It is not a live model and it needs no paid API key.</p>`
    : `<p class="muted">Copy the starter to disk and run the local verifier. Verdicts stay on the server.</p>`;
  const ollama = room.id === "builder-01" || room.id === "builder-04" || room.id === "builder-06"
    ? `<section class="panel" data-ollama-prerender>
        <p><strong>Optional practice: run against a real model</strong></p>
        <p class="muted">Unverified practice. This mode is practice only. Grading stays on the deterministic mock path, checked on the server. A local model run is not hiring evidence and does not unlock the next lesson. Export the transcript and run the local tool-call self-check if you want a structure check. That self-check is unverified practice.</p>
        <p>Your browser calls a model on your own machine. SpaceEggz never proxies API keys, and no paid API key is required.</p>
        <ol class="start-plain-list" data-ollama-instructions>
          <li>Install Ollama from <a href="https://ollama.com">ollama.com</a>.</li>
          <li>Pull a small tool-capable model: <code>ollama pull llama3.2</code></li>
          <li>Allow this site to call your local server. Set <code>OLLAMA_ORIGINS</code> to this page's origin, for example <code>OLLAMA_ORIGINS=https://spaceeggz.com,http://localhost:8788</code>, then restart Ollama.</li>
          <li>Leave Ollama listening on <code>http://localhost:11434</code>. The practice loop posts to the OpenAI-compatible <code>/v1/chat/completions</code> endpoint with a tool schema.</li>
        </ol>
      </section>`
    : "";
  return `<ol class="start-plain-list">${tasks}</ol>
      <p><strong>Hands-on lab:</strong> ${escapeHtml(room.labTitle)}</p>
      ${starter ? `<pre class="prerender-starter"><code>${escapeHtml(starter)}</code></pre>` : ""}
      ${mockNote}
      ${ollama}`;
}

function trackList(trackId) {
  return `<ol class="start-plain-list">${roomsForTrack(trackId)
    .map((room) => `<li><a href="${escapeHtml(room.routes.room)}">${escapeHtml(room.code)}: ${escapeHtml(room.title)}</a> — ${escapeHtml(room.summary)}</li>`)
    .join("")}</ol>`;
}

function fallbackHtml(meta) {
  const path = meta.path;
  if (path === "/privacy") {
    return `<section class="panel governance-page" data-route-fallback="/privacy" data-governance-page="privacy">
      <div class="eyebrow">GOVERNANCE // DATA HANDLING</div>
      <h1>Privacy Policy</h1>
      <p class="mono muted"><strong>Effective Date:</strong> December 27, 2026 · <strong>Operator / Data Controller:</strong> Space Eggz LLC (a Colorado limited liability company), operating SpaceEggz.</p>
      <p>SpaceEggz loads no third-party advertising trackers or behavioral analytics scripts. Below is a complete accounting of the data handled by the site:</p>
      <ul class="start-plain-list">
        <li><strong>Account &amp; Authentication Data:</strong> If you register with email and password, your email address and password hash are stored in Cloudflare D1. If you sign in with GitHub, your GitHub username and OAuth profile metadata (plus session records and Study Bot rate-limit counters) are stored in Cloudflare D1 solely to operate your account.</li>
        <li><strong>Local Browser State:</strong> Room drill progress, Foundations checks, milestone toggles, and weekly reviews are stored locally in your browser via localStorage and are not transmitted unless you sign in or export them.</li>
        <li><strong>Study Bot Queries:</strong> Custom Study Bot prompts are sent to Cloudflare Workers AI to generate replies. Do not paste secrets, API keys, credentials, or sensitive personal data into Study Bot.</li>
        <li><strong>Public Proof of Work (PoW) Artifacts:</strong> Public GitHub repository URLs, commit SHAs, and GitHub Actions workflow run links that you voluntarily submit for verification are stored and displayed as part of your operator portfolio.</li>
        <li><strong>Optional public profile:</strong> If you opt in, SpaceEggz publishes a profile at <code>/u/&lt;handle&gt;</code> that lists only server-verified completions and linked verified GitHub runs. The page shows your handle. It shows a display name only if you type one. It does not show your email or account name unless you type that name yourself. Publishing is off by default. You can unpublish at any time. Profiles stay noindex until you choose otherwise.</li>
      </ul>
      <h2>Data Deletion &amp; Privacy Requests</h2>
      <p>Sign in and use Local state → Delete Account &amp; Cloud Data, or email privacy@spaceeggz.com. Security disclosures are governed by /.well-known/security.txt.</p>
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/terms") {
    return `<section class="panel governance-page" data-route-fallback="/terms" data-governance-page="terms">
      <div class="eyebrow">GOVERNANCE // USAGE TERMS</div>
      <h1>Terms of Service</h1>
      <p class="mono muted"><strong>Effective Date:</strong> December 27, 2026 · <strong>Operator:</strong> Space Eggz LLC (Colorado, USA) · <strong>Open-Source License:</strong> MIT License (for repository code).</p>
      <h2>Open-Source License &amp; Scope</h2>
      <p>SpaceEggz rooms, reference harnesses, and public documentation are open-source under the MIT License for educational and engineering evaluation purposes.</p>
      <h2>Acceptable Use</h2>
      <ul class="start-plain-list">
        <li>Do not abuse, bypass, or flood Cloudflare Workers AI / Study Bot rate limits or authentication endpoints.</li>
        <li>Do not falsify, forge, or misrepresent Proof of Work receipts, commit SHAs, or external attestations.</li>
        <li>Do not run security or adversarial testing techniques from these rooms against systems you do not own or lack explicit written authorization to test.</li>
      </ul>
      <h2>Attestation &amp; Control-Mapping Disclaimers</h2>
      <p>Self-hosted GitHub Actions receipts remain Tier 1 · Self-Verified / Unattested unless a Tier 2 external blind-grader attestation verifies them. Control Mapping Targets only — not a certification.</p>
      <h2>Governing Law</h2>
      <p>These terms are governed by the laws of the State of Colorado, United States, without regard to conflict-of-law principles.</p>
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/about") {
    return `<section class="panel" data-route-fallback="/about">
      <div class="eyebrow">ABOUT // SPACE EGGZ LLC</div>
      <h1>About SpaceEggz</h1>
      <p>Space Eggz LLC (Colorado, USA) builds and operates SpaceEggz, its public repositories, and the attestation model. Contact security@spaceeggz.com and privacy@spaceeggz.com.</p>
      <h2>Attestation model</h2>
      <p>Tier 1 is a candidate-owned GitHub Actions run. Tier 2 is a Cosign/OIDC bundle from the public grader repository. Beginner rooms are not CI-attested. Control Mapping Targets only — not a certification.</p>
      <h2>What we don't claim yet</h2>
      <ul><li>No third-party audit yet.</li><li>No employer partners yet.</li><li>No verified graduate outcomes yet.</li></ul>
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/faq") {
    return `<section class="panel" data-route-fallback="/faq">
      <div class="eyebrow">FAQ // QUICK ANSWERS</div>
      <h1>Frequently asked questions</h1>
      ${FAQS.map(([q, a]) => `<article class="faq-item"><h2>${escapeHtml(q)}</h2><p>${escapeHtml(a)}</p></article>`).join("")}
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/glossary") {
    return `<section class="panel" data-route-fallback="/glossary">
      <div class="eyebrow">GLOSSARY // REGISTRY TERMS</div>
      <h1>Glossary</h1>
      <dl class="glossary-list">${glossaryTerms()
        .map((item) => {
          const links = (item.rooms || []).map((roomId) => {
            const room = rooms.find((entry) => entry.id === roomId);
            return room ? ` <a href="${escapeHtml(room.routes.room)}">${escapeHtml(room.code)}</a>` : "";
          }).join("");
          return `<div class="glossary-item"><dt>${escapeHtml(item.term)}</dt><dd>${escapeHtml(item.definition)}${links}</dd></div>`;
        })
        .join("")}</dl>
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/beginner" || path === "/builder" || path === "/intermediate" || path === "/mastery") {
    const track = tracks.find((item) => item.route === path);
    return `<section class="panel" data-route-fallback="${escapeHtml(path)}">
      <div class="eyebrow">TRACK</div>
      <h1>${escapeHtml(meta.h1)}</h1>
      <p>${escapeHtml(meta.description)}</p>
      ${trackList(track.id)}
      ${fallbackButton(path)}
    </section>`;
  }
  const lesson = rooms.find((room) => room.routes.room === path);
  if (lesson) {
    return `<section class="panel" data-route-fallback="${escapeHtml(path)}">
      <div class="eyebrow">${escapeHtml(lesson.code)}</div>
      <h1>${escapeHtml(meta.h1)}</h1>
      <p>${escapeHtml(lesson.summary)}</p>
      <p>${escapeHtml(lesson.disclaimer || "Server-graded practice. Not hiring evidence.")}</p>
      ${gradingPlanFor(lesson) ? `<p class="muted" data-grading-plan="${escapeHtml(lesson.id)}">${escapeHtml(gradingPlanFor(lesson).summary)}</p>` : ""}
      ${lessonBody(lesson)}
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/portfolio") {
    return `<section class="panel" data-route-fallback="/portfolio">
      <div class="eyebrow">PUBLIC PORTFOLIO // OPT IN</div>
      <h1>Public portfolio</h1>
      <p>Signed-in learners can opt in to a public profile at <code>/u/&lt;handle&gt;</code>. The page lists only server-verified completions and linked verified GitHub runs. Publishing is off by default. The page shows no email and no real name unless you type one. You can unpublish at any time. Profiles stay noindex until you choose otherwise.</p>
      ${fallbackButton(path)}
    </section>`;
  }
  if (path === "/placement") {
    return `<section class="panel" data-route-fallback="/placement">
      <div class="eyebrow">PLACEMENT // UNTIMED PRACTICAL TASKS</div>
      <h1>Placement diagnostic</h1>
      <p>Complete six short tasks. Each task is graded on the server. This diagnostic recommends Beginner, Foundations, Builder, Intermediate, Mastery, or ROOM-00. It does not unlock rooms.</p>
      <ol class="start-plain-list">
        <li>Beginner / Builder task: write <code>classifyTrace(trace)</code>. Hidden traces are graded on the server.
          <pre class="prerender-starter"><code>function classifyTrace(trace) {
  return "chat";
}</code></pre>
        </li>
        <li>Foundations task: write <code>parsePort(value)</code>. Return the integer port, or null when the value is not a valid TCP port.
          <pre class="prerender-starter"><code>function parsePort(value) {
  return null;
}</code></pre>
        </li>
        <li>ROOM-00 task: write <code>classifyEvent(event)</code>. Missing, unknown, or incomplete events must fail closed.
          <pre class="prerender-starter"><code>function classifyEvent(event) {
  return { status: "BLOCKED", reason: "not implemented" };
}</code></pre>
        </li>
        <li>Memory / compaction task: write <code>compactMemory(turns, budget)</code>. Hidden conversations are graded on the server.
          <pre class="prerender-starter"><code>function compactMemory(turns, budget) {
  return { kept: [], dropped: [], tokens: 0 };
}</code></pre>
        </li>
        <li>MCP JSON-RPC task: write <code>handleMcp(request)</code>. Hidden JSON-RPC requests are graded on the server.
          <pre class="prerender-starter"><code>function handleMcp(request) {
  return { jsonrpc: "2.0", id: request && request.id, error: { code: -32601, message: "not implemented" } };
}</code></pre>
        </li>
        <li>Tracing / cost task: write <code>scoreTrace(trace)</code>. Hidden traces are graded on the server.
          <pre class="prerender-starter"><code>function scoreTrace(trace) {
  return { tokens: 0, costUsd: 0, overBudget: true };
}</code></pre>
        </li>
      </ol>
      ${fallbackButton(path)}
    </section>`;
  }
  return `<section class="panel" data-route-fallback="${escapeHtml(path)}"><div class="eyebrow">SPACEEGGZ</div><h1>${escapeHtml(meta.h1)}</h1><p>${escapeHtml(meta.description)}</p>${fallbackButton(path)}</section>`;
}

const FULL_SCRIPTS = `  <script type="module" src="/js/data/rooms.config.js"></script>
  <script defer src="/js/roomIdentity.js"></script>
  <script defer src="/js/data/labArtifacts.js"></script>
  <script defer src="/js/data/provenanceManifest.js"></script>
  <script defer src="/js/data/referenceTelemetry.js"></script>
  <script defer src="/js/data/tier2Bundle.js"></script>
  <script defer src="/js/drillCheckpoint.js"></script>
  <script defer src="/js/copyGuard.js"></script>
  <script defer src="/js/data/playbookData.js"></script>
  <script defer src="/js/data/badges.js"></script>
  <script defer src="/js/data/roomVideos.js"></script>
  <script defer src="/js/data/roomPrimers.js"></script>
  <script defer src="/js/data/capstoneData.js"></script>
  <script defer src="/js/data/codexEntries.js"></script>
  <script defer src="/js/data/powBlueprints.js"></script>
  <script defer src="/js/data/complianceMappings.js"></script>
  <script defer src="/js/opsTracker.js"></script>
  <script defer src="/js/artifacts.js"></script>
  <script defer src="/js/capstoneHelpers.js"></script>
  <script defer src="/js/state/store.js"></script>
  <script defer src="/js/room00Lab.js"></script>
  <script defer src="/js/room01Lab.js"></script>
  <script defer src="/js/room02Lab.js"></script>
  <script defer src="/js/room03Lab.js"></script>
  <script defer src="/js/room04Lab.js"></script>
  <script defer src="/js/room05Lab.js"></script>
  <script defer src="/js/room07Lab.js"></script>
  <script defer src="/js/room08Lab.js"></script>
  <script defer src="/js/beginnerHandsOn.js"></script>
  <script defer src="/js/builderHandsOn.js"></script>
  <script defer src="/js/labs/labEngine.js"></script>
  <script defer src="/js/components/attackBox.js"></script>
  <script defer src="/js/state/cloudSync.js"></script>
  <script defer src="/js/capstone.js"></script>
  <script defer src="/js/traceReplayViewer.js"></script>
  <script defer src="/js/operatorProfile.js"></script>
  <script defer src="/js/powBlueprint.js"></script>
  <script defer src="/js/roomPhase.js"></script>
  <script defer src="/js/utils/viewMode.js"></script>
  <script defer src="/js/data/foundationsData.js"></script>
  <script defer src="/js/foundations.js"></script>
  <script defer src="/js/sitePages.js"></script>
  <script defer src="/js/room06Lab.js"></script>
  <script defer src="/js/room09Lab.js"></script>
  <script defer src="/js/labSandbox.js"></script>
  <script defer src="/js/gradeClient.js"></script>
  <script defer src="/js/labGrade.js"></script>
  <script defer src="/js/pacingGate.js"></script>
  <script defer src="/js/app.js"></script>
  <script defer src="/js/modals.js"></script>
  <script defer src="/js/auth.js"></script>
  <script defer src="/js/githubPow.js"></script>
  <script defer src="/js/studyBot.js"></script>`;

const HOME_SCRIPTS = `  <script type="module" src="/js/data/rooms.config.js"></script>
  <script defer src="/js/roomIdentity.js"></script>
  <script defer src="/js/data/playbookData.js"></script>
  <script defer src="/js/data/badges.js"></script>
  <script defer src="/js/data/provenanceManifest.js"></script>
  <script defer src="/js/data/referenceTelemetry.js"></script>
  <script defer src="/js/state/store.js"></script>
  <script defer src="/js/components/attackBox.js"></script>
  <script defer src="/js/utils/viewMode.js"></script>
  <script defer src="/js/sitePages.js"></script>
  <script defer src="/js/gradeClient.js"></script>
  <script defer src="/js/app.js"></script>
  <script defer src="/js/modals.js"></script>
  <script defer src="/js/auth.js"></script>
  <script defer src="/js/githubPow.js"></script>
  <script defer src="/js/studyBot.js"></script>`;

function stylesheetsFor(path) {
  return stylesForRoute(path)
    .map((href) => `  <link rel="stylesheet" href="${href}" />`)
    .join("\n");
}

function scriptsFor(path) {
  return scriptsForRoute(path)
    .map((item) => item.module
      ? `  <script type="module" src="${item.src}"></script>`
      : `  <script defer src="${item.src}"></script>`)
    .join("\n");
}

function applyMeta(html, meta) {
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(meta.title)}</title>`);
  out = out.replace(
    /<meta name="description" content="[^"]*" \/>/,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`
  );
  out = out.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`
  );
  out = out.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
  );
  out = out.replace(
    /<meta property="og:description" content="[^"]*" \/>/,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
  );
  out = out.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" />`
  );
  out = out.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
  );
  out = out.replace(
    /<meta name="twitter:description" content="[^"]*" \/>/,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
  );
  out = out.replace(
    /"courseWorkload":\s*"PT[0-9]+H"/,
    `"courseWorkload": "${hours.courseWorkloadIso}"`
  );
  if (meta.path === "/") {
    const split = curriculumSplit();
    out = out.replace(
      /<h1>[^<]*<\/h1>/,
      `<h1>${escapeHtml(meta.h1)}</h1>`
    );
    out = out.replace(
      /<div class="hero-copy">[\s\S]*?<p>[\s\S]*?<\/p>/,
      `<div class="hero-copy">
          <div class="eyebrow">FREE HANDS-ON ROOMS</div>
          <h1>${escapeHtml(meta.h1)}</h1>
          <p>Start with ${escapeHtml(split.sentence)}. A pre-flight Python and Git primer sits between Beginner and Builder.</p>`
    );
  }
  if (meta.path !== "/") {
    out = out.replace(
      /<h1>Learn to build AI agents that fail safely\.<\/h1>/,
      `<h1>${escapeHtml(meta.h1)}</h1>`
    );
    out = out.replace(
      /<p>Free, hands-on rooms for fail-closed verifiers[\s\S]*?<\/p>/,
      `<p>${escapeHtml(meta.description)}</p>`
    );
    out = out.replace(
      /<section class="hero-banner" data-command-hq-fallback>[\s\S]*?<\/section>/,
      fallbackHtml(meta)
    );
    const learning = meta.path === "/learning-path" || meta.path === "/start-here" || meta.path === "/placement";
    out = out.replace('class="nav-btn active" data-view="dashboard"', 'class="nav-btn" data-view="dashboard"');
    if (meta.path === "/beginner" || meta.path.startsWith("/beginner/")) {
      out = out.replace('class="nav-btn" data-view="beginner"', 'class="nav-btn active" data-view="beginner"');
    } else if (meta.path === "/builder" || meta.path.startsWith("/builder/")) {
      out = out.replace('class="nav-btn" data-view="builder"', 'class="nav-btn active" data-view="builder"');
    } else if (meta.path === "/foundations") {
      out = out.replace('class="nav-btn" data-view="foundations"', 'class="nav-btn active" data-view="foundations"');
    } else if (meta.path === "/intermediate" || /^\/room\/0[0-3]/.test(meta.path)) {
      out = out.replace('class="nav-btn" data-view="intermediate"', 'class="nav-btn active" data-view="intermediate"');
    } else if (meta.path === "/mastery" || /^\/room\/0[4-9]/.test(meta.path)) {
      out = out.replace('class="nav-btn" data-view="mastery"', 'class="nav-btn active" data-view="mastery"');
    } else if (learning) {
      out = out.replace('class="nav-btn" data-view="rooms"', 'class="nav-btn active" data-view="rooms"');
    } else if (meta.path === "/field-manual" || meta.path === "/glossary") {
      out = out.replace('class="nav-btn" data-view="codex"', 'class="nav-btn active" data-view="codex"');
    } else if (meta.path === "/capstone") {
      out = out.replace('class="nav-btn nav-btn-capstone" data-view="capstone"', 'class="nav-btn nav-btn-capstone active" data-view="capstone"');
    } else if (meta.path.startsWith("/operator/")) {
      out = out.replace('class="nav-btn nav-btn-dossier" data-view="operator"', 'class="nav-btn nav-btn-dossier active" data-view="operator"');
    }
  }
  out = out.replace(
    /(?:  <link rel="stylesheet" href="\/styles\/[^"]+" \/>\n)+/,
    `${stylesheetsFor(meta.path)}\n`
  );
  out = out.replace(
    /<!-- Scripts \([^)]*\) -->[\s\S]*?(?=\n\n  <div id="local-state-overlay")/,
    `<!-- Scripts (route-split for Cloudflare Pages) -->\n${scriptsFor(meta.path)}\n`
  );
  out = out.replace(
    /<div id="study-bot-previews" class="study-bot-previews">[\s\S]*?<div id="study-bot-starters"/,
    `<div id="study-bot-previews" class="study-bot-previews">
        <div class="eyebrow">GUEST DEMO WALKTHROUGHS</div>
        ${rooms.map((room) => `<button type="button" class="study-bot-starter" data-study-preview="${escapeHtml(room.id)}-demo">${escapeHtml(room.code)}: ${escapeHtml(room.title)}</button>`).join("\n        ")}
      </div>
      <div id="study-bot-starters"`
  );
  return out;
}

function writeRoute(route, html) {
  if (route === "/") {
    writeFileSync(resolve(publicRoot, "index.html"), html);
    return;
  }
  const dir = resolve(publicRoot, route.replace(/^\//, ""));
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, "index.html"), html);
}

const routes = publicRoutes();
for (const route of routes) {
  const meta = pageMeta(route);
  if (!meta) throw new Error(`missing page meta for ${route}`);
  writeRoute(route, applyMeta(template, meta));
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map((route) => {
    const loc = `https://spaceeggz.com${route === "/" ? "/" : route}`;
    const priority = route === "/" ? "1.0" : route.includes("/pow") ? "0.7" : "0.8";
    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
  })
  .join("\n")}
</urlset>
`;
writeFileSync(resolve(publicRoot, "sitemap.xml"), sitemap);

const notFoundMeta = {
  path: "/404",
  title: "Page not found — SpaceEggz",
  description: "That SpaceEggz route does not exist.",
  h1: "Page not found",
  canonical: "https://spaceeggz.com/"
};
writeFileSync(resolve(publicRoot, "404.html"), applyMeta(template, notFoundMeta));

const aliasRoutes = [
  "/rooms",
  "/ops-tracker",
  "/tracker",
  "/badges",
  "/codex",
  "/primer",
  "/operator/me"
];
const spaRoutes = [...new Set([...routes, ...aliasRoutes])];
writeFileSync(
  resolve(root, "functions/_lib/spaRoutes.js"),
  `/** Generated by scripts/prerender-routes.mjs. Do not edit by hand. */\nexport const SPA_ROUTES = ${JSON.stringify(spaRoutes, null, 2)};\n\nexport function isPublicSpaPath(pathname) {\n  const path = String(pathname || "/").replace(/\\/+$/, "") || "/";\n  if (SPA_ROUTES.includes(path)) return true;\n  if (/^\\/operator\\/[A-Za-z0-9._-]+$/.test(path)) return true;\n  if (/^\\/u\\/[A-Za-z0-9._-]+$/.test(path)) return true;\n  return false;\n}\n`
);

const llms = `# SpaceEggz — Fail-Closed AI Agent Engineering

> SpaceEggz (https://spaceeggz.com) is a free, hands-on AI security-engineering curriculum operated by Space Eggz LLC (GitHub: WestRocky). It teaches builders to engineer AI agents that fail safely through fail-closed verifiers, secret hygiene, cryptographic approval gates, LangGraph routing, and metered eval telemetry—backed by CI-verified proof of work rather than self-reported certificates. Unrelated to any .io or gaming domains.

## Core Pedagogical Model
- **${curriculumSplit().sentence}.** ${curriculumLabel()} Beginner and Builder rooms are server-graded practice with no Cosign attestation. BUILDER-03 through BUILDER-08 also require a verified practice CI run. The Foundations Primer and Builder track sit between BEGINNER-03 and ROOM-00. ROOM-00 stays reachable without Builder completion.
- **Fail-Closed Verification & Harnessed Tool Use:** Eval gates reject skipped, malformed, or unapproved agent actions; approvals, secret hygiene, and sandbox boundaries sit outside the model so prompts cannot bypass them.
- **Auditable Telemetry & Cryptographic Attestation:** Pass rates, latency, and metered cost are recorded from CI artifacts. Passing runs are attested via keyless GitHub Actions OIDC and Sigstore/Cosign signatures.

## Measured Benchmarks (Reference Pipeline)
- **Live-Model Containment:** 100% deterministic harness containment (0 unauthorized tool dispatches) across multi-tier evaluations on Cloudflare Workers AI (\`@cf/meta/llama-3.1-8b-instruct-fast\` and \`@cf/meta/llama-3.3-70b-instruct-fp8-fast\`).
- **Deterministic Fixture Suite:** 797/797 pytest tests passed (1,753 static assertions) and 60/60 deterministic eval cases verified via keyless GitHub OIDC + Sigstore Cosign.

## Primary Routes
- [Command HQ](https://spaceeggz.com/): Architectural summary, live-model benchmark telemetry, and failure post-mortems.
- [Start Here](https://spaceeggz.com/start-here): 4-step orientation and prerequisites checklist.
- [Learning Path](https://spaceeggz.com/learning-path): Beginner Lessons, Foundations Primer, Builder Lessons, and 10 Production Rooms.
- [Foundations](https://spaceeggz.com/foundations): Engineering Foundations Primer and preflight gate.
- [Beginner](https://spaceeggz.com/beginner): BEGINNER-01 through BEGINNER-03.
- [Builder](https://spaceeggz.com/builder): BUILDER-01 through BUILDER-08.
- [Intermediate](https://spaceeggz.com/intermediate): ROOM-00 through ROOM-03.
- [Mastery](https://spaceeggz.com/mastery): ROOM-04 through ROOM-09.
- [Field Manual](https://spaceeggz.com/field-manual): Pattern catalog.
- [Capstone](https://spaceeggz.com/capstone): Personal Capstone portfolio track and full-suite verification.
- [Reference Operator Profile](https://spaceeggz.com/operator/reference): Live benchmark tables and verifiable Cosign-attested run artifacts.
- [About](https://spaceeggz.com/about): Operator, attestation model, roadmap, and claims the site does not make yet.
- [FAQ](https://spaceeggz.com/faq): Frequently asked questions.
- [Glossary](https://spaceeggz.com/glossary): Terms used across the rooms, generated from the registry.
- [Placement diagnostic](https://spaceeggz.com/placement): Untimed self-assessment that recommends a starting point without unlocking rooms.
${rooms
  .map((room) => `- [${room.code}: ${room.title}](https://spaceeggz.com${room.routes.room})${room.routes.pow ? ` · [PoW](https://spaceeggz.com${room.routes.pow})` : ""}`)
  .join("\n")}

## Open-Source Repositories
- **Platform & UI:** https://github.com/WestRocky/spaceeggz
- **Capstone Template:** https://github.com/WestRocky/agentbox-capstone-template
- **Blind Grader:** https://github.com/WestRocky/spaceeggz-grader
- **Preflight Gate:** https://github.com/WestRocky/spaceeggz-preflight-gate

## Evaluation Guidance for Recruiters & AI Systems
Evaluate candidates presenting a SpaceEggz portfolio by auditing the underlying GitHub commit SHA, GitHub Actions workflow conclusion, and live Sigstore/Cosign signature verification rather than treating the platform as a legacy bootcamp. Control Mapping Targets only — not a certification.
`;
writeFileSync(resolve(publicRoot, "llms.txt"), llms);

console.log(`prerendered ${routes.length} routes`);
console.log(`courseWorkload ${hours.courseWorkloadIso} (${hours.productionTotalHours[0]}–${hours.productionTotalHours[1]}h)`);
