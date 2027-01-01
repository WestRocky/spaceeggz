import { mkdtempSync, readFileSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const scratch = mkdtempSync(join(tmpdir(), "spaceeggz-prerender-"));
cpSync(join(root, "public"), join(scratch, "public"), { recursive: true });
cpSync(join(root, "scripts"), join(scratch, "scripts"), { recursive: true });
cpSync(join(root, "functions"), join(scratch, "functions"), { recursive: true });

const result = spawnSync(process.execPath, ["scripts/prerender-routes.mjs"], {
  cwd: scratch,
  encoding: "utf8"
});
if (result.status !== 0) {
  console.error(result.stdout);
  console.error(result.stderr);
  rmSync(scratch, { recursive: true, force: true });
  process.exit(result.status || 1);
}

const files = [
  "public/index.html",
  "public/privacy/index.html",
  "public/terms/index.html",
  "public/beginner/index.html",
  "public/intermediate/index.html",
  "public/mastery/index.html",
  "public/beginner/01/index.html",
  "public/beginner/02/index.html",
  "public/beginner/03/index.html",
  "public/builder/index.html",
  "public/builder/01/index.html",
  "public/builder/02/index.html",
  "public/builder/03/index.html",
  "public/builder/04/index.html",
  "public/builder/05/index.html",
  "public/builder/06/index.html",
  "public/builder/07/index.html",
  "public/builder/08/index.html",
  "public/builder/live/index.html",
  "public/foundations/index.html",
  "public/learning-path/index.html",
  "public/start-here/index.html",
  "public/capstone/index.html",
  "public/field-manual/index.html",
  "public/contact/index.html",
  "public/operator/reference/index.html",
  "public/room/00/index.html",
  "public/room/01/index.html",
  "public/room/02/index.html",
  "public/room/03/index.html",
  "public/room/04/index.html",
  "public/room/05/index.html",
  "public/room/06/index.html",
  "public/room/07/index.html",
  "public/room/08/index.html",
  "public/room/09/index.html",
  "public/placement/index.html",
  "public/portfolio/index.html",
  "public/about/index.html",
  "public/faq/index.html",
  "public/glossary/index.html",
  "public/ops-tracker/index.html",
  "public/operator/me/index.html",
  "public/llms.txt",
  "public/sitemap.xml"
];

const problems = [];
for (const rel of files) {
  const committed = readFileSync(join(root, rel), "utf8");
  const generated = readFileSync(join(scratch, rel), "utf8");
  if (committed !== generated) problems.push(`${rel} drifted from scripts/prerender-routes.mjs`);
}
rmSync(scratch, { recursive: true, force: true });
if (problems.length) {
  throw new Error(problems.join("\n"));
}
console.log("prerender drift check passed");
