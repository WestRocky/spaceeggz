import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  privacyPolicy,
  renderPrivacyPolicyList
} from "../public/js/data/rooms.config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const expectedList = renderPrivacyPolicyList();
const prerendered = readFileSync(resolve(root, "public/privacy/index.html"), "utf8");
const appJs = readFileSync(resolve(root, "public/js/app.js"), "utf8");
const prerenderScript = readFileSync(resolve(root, "scripts/prerender-routes.mjs"), "utf8");

function extractPolicyList(html) {
  const match = html.match(/<ul class="start-plain-list">([\s\S]*?)<\/ul>/);
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
}

const problems = [];
if (privacyPolicy.effectiveDate !== "December 30, 2026") {
  problems.push("privacy Effective Date drifted from December 30, 2026");
}
if (!prerendered.includes(`<strong>Effective Date:</strong> ${privacyPolicy.effectiveDate}`)) {
  problems.push("prerendered /privacy is missing the shared Effective Date");
}
if (extractPolicyList(prerendered) !== expectedList.replace(/\s+/g, " ").trim()) {
  problems.push("prerendered /privacy policy list differs from the shared policy source");
}
if (!prerendered.includes("Optional public profile:")) {
  problems.push("prerendered /privacy is missing the optional public profile bullet");
}
if (!appJs.includes("renderPrivacyPolicyList")) {
  problems.push("public/js/app.js does not render the shared privacy policy list");
}
if (!appJs.includes("privacyPolicy")) {
  problems.push("public/js/app.js does not read the shared privacy policy source");
}
if (appJs.includes("Public Proof of Work (PoW) Artifacts:")) {
  problems.push("public/js/app.js still hardcodes privacy policy bullets");
}
if (!prerenderScript.includes("renderPrivacyPolicyList")) {
  problems.push("scripts/prerender-routes.mjs does not render the shared privacy policy list");
}

if (problems.length) {
  throw new Error(problems.join("\n"));
}
console.log("privacy policy drift check passed");
