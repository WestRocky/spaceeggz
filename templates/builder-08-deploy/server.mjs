import { createServer } from "node:http";

/**
 * STARTER: BUILDER-08 deploy handler. Implement handleRequest.
 * HTTP listen scaffolding stays in place. A fresh copy of this file fails the
 * required tests. Completion requires your own passing implementation.
 */

export function handleRequest(request, state = { idempotency: {}, logs: [] }) {
  /**
   * Handle one HTTP-shaped request.
   * Contract: GET /health is open. Mutating /v1/run needs auth, a goal, an
   * idempotency key, timeout handling, and structured logs. Duplicate keys
   * replay the first result.
   */
  throw new Error("STARTER: implement handleRequest");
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
    let result;
    try {
      result = handleRequest({
        method: req.method,
        path: req.url,
        headers: req.headers,
        body,
        timeoutMs: 2000,
        elapsedMs: Date.now() - started
      });
    } catch {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "handler failed" }));
      return;
    }
    res.writeHead(result.status, { "content-type": "application/json" });
    res.end(JSON.stringify(result.body));
  });
  server.listen(port);
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
