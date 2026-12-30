import { createServer } from "node:http";

const TOKEN = process.env.AGENT_TOKEN || "lab-token";
const store = { idempotency: {}, logs: [] };

function headerValue(headers, name) {
  const source = headers || {};
  return source[name] || source[name.toLowerCase()] || source[name.replace(/(^|-)([a-z])/g, (_, p, c) => p + c.toUpperCase())] || "";
}

export function handleRequest(request, state = store) {
  if (!state.idempotency) state.idempotency = {};
  if (!Array.isArray(state.logs)) state.logs = [];
  const method = String(request.method || "").toUpperCase();
  const path = String(request.path || "");
  const headers = request.headers || {};
  if (method === "GET" && path === "/health") {
    state.logs.push({ event: "health", status: 200 });
    return { status: 200, body: { ok: true } };
  }
  if (method !== "POST" || path !== "/v1/run") {
    return { status: 404, body: { error: "not found" } };
  }
  const auth = String(headers.authorization || headers.Authorization || "");
  if (auth !== `Bearer ${TOKEN}`) return { status: 401, body: { error: "unauthorized" } };
  const body = request.body && typeof request.body === "object" ? request.body : null;
  if (!body || typeof body.goal !== "string" || !body.goal.trim()) {
    return { status: 400, body: { error: "goal is required" } };
  }
  const timeoutMs = Number(request.timeoutMs);
  const simulated = body && Number(body.simulateElapsedMs);
  const elapsedMs = Number.isFinite(simulated) ? simulated : (Number(request.elapsedMs) || 0);
  if (Number.isFinite(timeoutMs) && timeoutMs > 0 && elapsedMs > timeoutMs) {
    return { status: 504, body: { error: "timeout" } };
  }
  const key = String(headers["idempotency-key"] || headers["Idempotency-Key"] || headerValue(headers, "idempotency-key") || "");
  if (!key) return { status: 400, body: { error: "idempotency key required" } };
  if (Object.prototype.hasOwnProperty.call(state.idempotency, key)) {
    return { status: 200, body: state.idempotency[key], replayed: true };
  }
  const result = { ok: true, goal: body.goal, echo: `handled:${body.goal}` };
  state.idempotency[key] = result;
  state.logs.push({ event: "handled", status: 200, key });
  return { status: 200, body: result, replayed: false };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve(null);
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

export function startServer(port = Number(process.env.PORT) || 8080) {
  const server = createServer(async (req, res) => {
    const started = Date.now();
    let body = null;
    try {
      body = req.method === "POST" ? await readBody(req) : null;
    } catch {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "invalid json" }));
      return;
    }
    const result = handleRequest({
      method: req.method,
      path: req.url,
      headers: req.headers,
      body,
      timeoutMs: 2000,
      elapsedMs: Date.now() - started
    });
    store.logs.push({ event: "http", path: req.url, status: result.status });
    res.writeHead(result.status, { "content-type": "application/json" });
    res.end(JSON.stringify(result.body));
  });
  server.listen(port);
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
