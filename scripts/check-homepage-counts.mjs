/**
 * Fail closed when homepage or SEO copy drifts from the canonical registry.
 */
import { readFileSync } from "node:fs";
import { curriculumSplit, homepageSeo, roomsForTrack } from "../public/js/data/rooms.config.js";

const split = curriculumSplit();
const seo = homepageSeo();
const problems = [];

if (roomsForTrack("beginner").length !== 3) problems.push("beginner count drifted from 3");
if (roomsForTrack("builder").length !== 8) problems.push("builder count drifted from 8");
if (split.beginnerCount !== 3 || split.builderCount !== 8) {
  problems.push(`curriculumSplit counts drifted: beginner=${split.beginnerCount} builder=${split.builderCount}`);
}
if (!split.sentence.includes("8 builder lessons")) {
  problems.push(`curriculumSplit sentence is stale: ${split.sentence}`);
}
if (split.sentence.includes("3 builder lessons")) {
  problems.push("curriculumSplit still says 3 builder lessons");
}

const surfaces = [
  ["public/index.html", readFileSync("public/index.html", "utf8")],
  ["public/llms.txt", readFileSync("public/llms.txt", "utf8")]
];

for (const [rel, text] of surfaces) {
  if (!text.includes(split.sentence) && rel.endsWith(".html")) {
    problems.push(`${rel} is missing the registry learning-path sentence`);
  }
  if (text.includes("3 builder lessons")) {
    problems.push(`${rel} still says 3 builder lessons`);
  }
}

const index = surfaces[0][1];
for (const needle of [seo.title, seo.description, split.sentence, "8 builder lessons"]) {
  if (!index.includes(needle)) problems.push(`public/index.html is missing registry SEO text: ${needle}`);
}
if (!index.includes(`<title>${seo.title}</title>`)) {
  problems.push("homepage <title> is not generated from the registry");
}
if (!index.includes(`property="og:title" content="${seo.title}"`)) {
  problems.push("homepage Open Graph title is not generated from the registry");
}
if (!index.includes(`name="twitter:title" content="${seo.title}"`)) {
  problems.push("homepage Twitter title is not generated from the registry");
}
if (!index.includes(`name="description" content="${seo.description}"`)) {
  problems.push("homepage meta description is not generated from the registry");
}
if (!index.includes(`property="og:description" content="${seo.description}"`)) {
  problems.push("homepage Open Graph description is not generated from the registry");
}
if (!index.includes(`name="twitter:description" content="${seo.description}"`)) {
  problems.push("homepage Twitter description is not generated from the registry");
}

if (problems.length) {
  throw new Error(`Homepage count drift:\n- ${problems.join("\n- ")}`);
}
console.log("homepage count drift check passed");
console.log(seo.title);
