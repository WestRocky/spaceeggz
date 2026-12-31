import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  privacyPolicy,
  renderPrivacyPolicyList
} from "../public/js/data/rooms.config.js";
import {
  renderPrivacyCookiesHtml,
  renderPrivacyHostingHtml
} from "./privacy-disclosures.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const expectedList = renderPrivacyPolicyList();
const expectedCookies = renderPrivacyCookiesHtml();
const expectedHosting = renderPrivacyHostingHtml();
const prerendered = readFileSync(resolve(root, "public/privacy/index.html"), "utf8");
const appJs = readFileSync(resolve(root, "public/js/app.js"), "utf8");
const prerenderScript = readFileSync(resolve(root, "scripts/prerender-routes.mjs"), "utf8");

function extractPolicyList(html) {
  const match = html.match(/<ul class="start-plain-list">([\s\S]*?)<\/ul>/);
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
}

const problems = [];
if (privacyPolicy.effectiveDate !== "December 31, 2026") {
  problems.push("privacy Effective Date drifted from December 31, 2026");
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
if (!prerendered.includes(expectedCookies)) {
  problems.push("prerendered /privacy is missing the shared Cookies section");
}
if (!prerendered.includes(expectedHosting)) {
  problems.push("prerendered /privacy is missing the shared Cloudflare hosting line");
}
if (!appJs.includes("renderPrivacyPolicyList")) {
  problems.push("public/js/app.js does not render the shared privacy policy list");
}
if (!appJs.includes("<h2>Cookies</h2>")) {
  problems.push("public/js/app.js does not render the Cookies section");
}
if (!appJs.includes("spaceeggz_session") || !appJs.includes("spaceeggz_github_oauth")) {
  problems.push("public/js/app.js is missing a site cookie name");
}
if (!appJs.includes("Cloudflare hosts and serves spaceeggz.com")) {
  problems.push("public/js/app.js does not render the Cloudflare hosting line");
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
if (!prerenderScript.includes("renderPrivacyCookiesHtml")) {
  problems.push("scripts/prerender-routes.mjs does not render the shared Cookies section");
}
if (!prerenderScript.includes("renderPrivacyHostingHtml")) {
  problems.push("scripts/prerender-routes.mjs does not render the shared Cloudflare hosting line");
}

if (problems.length) {
  throw new Error(problems.join("\n"));
}
console.log("privacy policy drift check passed");
