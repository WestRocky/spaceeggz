import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(resolve(root, "required_tests.json"), "utf8"));
const source = readFileSync(resolve(root, manifest.testFile), "utf8");
const found = [...source.matchAll(/test\("([^"]+)"/g)].map((match) => match[1]);
const missing = manifest.required.filter((name) => !found.includes(name));
if (missing.length || found.length !== manifest.exact || /\bskip\s*:/.test(source) || /\.skip\(/.test(source)) {
  console.error("required test manifest failed", missing, found);
  process.exit(1);
}
console.log("required tests intact:", manifest.exact);
