/**
 * Split public/styles/main.css into a critical core plus per-route sheets.
 * main.css stays the concatenated source of truth for tests that read it.
 *
 *   node scripts/split-css.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(resolve(root, "public/styles/main.css"), "utf8");
const lines = source.split(/\n/);

function slice(start, end) {
  return `${lines.slice(start - 1, end).join("\n").trim()}\n`;
}

const files = {
  "core.css": [
    slice(1, 630),
    slice(1793, 2658),
    slice(2725, 3469),
    slice(4631, 4683),
    slice(4865, 4944),
    slice(6016, 6674)
  ].join("\n"),
  "home.css": [slice(631, 1061), slice(4684, 4864)].join("\n"),
  "practice.css": slice(2659, 2724),
  "room.css": [
    slice(1062, 1792),
    slice(3470, 3606),
    slice(4950, 5608),
    slice(5609, 6015)
  ].join("\n"),
  "dossier.css": [slice(3607, 4630), slice(6675, lines.length)].join("\n"),
  "policy.css": slice(4945, 4949)
};

for (const [name, body] of Object.entries(files)) {
  writeFileSync(resolve(root, "public/styles", name), body.endsWith("\n") ? body : `${body}\n`);
  console.log(`${name} ${Buffer.byteLength(body)}`);
}
