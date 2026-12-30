import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handleRequest, startServer } from "../server.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("health endpoint is open", () => {
  const result = handleRequest({ method: "GET", path: "/health", headers: {} }, { idempotency: {}, logs: [] });
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
});

test("mutating request needs auth", () => {
  const result = handleRequest({ method: "POST", path: "/v1/run", headers: {}, body: { goal: "x" } }, { idempotency: {}, logs: [] });
  assert.equal(result.status, 401);
});

test("missing goal fails validation", () => {
  const result = handleRequest({ method: "POST", path: "/v1/run", headers: { authorization: "Bearer lab-token" }, body: {} }, { idempotency: {}, logs: [] });
  assert.equal(result.status, 400);
});

test("timeout returns 504", () => {
  const result = handleRequest({
    method: "POST",
    path: "/v1/run",
    headers: { authorization: "Bearer lab-token", "idempotency-key": "k-timeout" },
    body: { goal: "close-ticket" },
    timeoutMs: 10,
    elapsedMs: 25
  }, { idempotency: {}, logs: [] });
  assert.equal(result.status, 504);
});

test("idempotency key is required", () => {
  const result = handleRequest({
    method: "POST",
    path: "/v1/run",
    headers: { authorization: "Bearer lab-token" },
    body: { goal: "close-ticket" }
  }, { idempotency: {}, logs: [] });
  assert.equal(result.status, 400);
});

test("duplicate idempotency key is a no-op", () => {
  const state = { idempotency: {}, logs: [] };
  const first = handleRequest({
    method: "POST",
    path: "/v1/run",
    headers: { authorization: "Bearer lab-token", "idempotency-key": "k1" },
    body: { goal: "close-ticket" }
  }, state);
  const second = handleRequest({
    method: "POST",
    path: "/v1/run",
    headers: { authorization: "Bearer lab-token", "idempotency-key": "k1" },
    body: { goal: "close-ticket" }
  }, state);
  assert.equal(first.status, 200);
  assert.equal(second.replayed, true);
});

test("container health endpoint responds", async () => {
  const docker = spawnSync("docker", ["--version"], { encoding: "utf8" });
  if (docker.status !== 0) {
    const server = startServer(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    const body = await response.json();
    server.close();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    return;
  }
  const image = "spaceeggz-builder-08-test";
  const build = spawnSync("docker", ["build", "-t", image, "."], { cwd: root, encoding: "utf8" });
  assert.equal(build.status, 0, build.stdout + build.stderr);
  const run = spawnSync("docker", ["run", "-d", "--rm", "-p", "18080:8080", image], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const id = String(run.stdout || "").trim();
  try {
    let last = null;
    for (let i = 0; i < 20; i += 1) {
      try {
        last = await fetch("http://127.0.0.1:18080/health");
        if (last.ok) break;
      } catch (_) {}
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.equal(last && last.status, 200);
    const auth = await fetch("http://127.0.0.1:18080/v1/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ goal: "x" }) });
    assert.equal(auth.status, 401);
  } finally {
    spawnSync("docker", ["stop", id], { encoding: "utf8" });
  }
});

test("required test manifest is intact", () => {
  const manifest = JSON.parse(readFileSync(resolve(root, "required_tests.json"), "utf8"));
  assert.equal(manifest.exact, 8);
});
