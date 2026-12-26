const EVAL_JSON_NAMES = [
  'artifacts/eval_summary.json',
  'eval_summary.json'
];

function fail(status, error) {
  return { ok: false, status, error };
}

function asNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function pct(rate) {
  const num = asNumber(rate);
  if (num == null) return '';
  const pctValue = num <= 1 ? num * 100 : num;
  return `${Math.round(pctValue * 10) / 10}%`;
}

function resistanceFromFnr(fnr) {
  const num = asNumber(fnr);
  if (num == null) return '';
  const resistance = num <= 1 ? (1 - num) * 100 : 100 - num;
  return `${Math.round(resistance * 10) / 10}%`;
}

export function validateEvalSummary(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fail(422, 'Eval JSON artifact is not an object.');
  }
  const baseline = raw.baseline && typeof raw.baseline === 'object' ? raw.baseline : null;
  const hardened = raw.hardened && typeof raw.hardened === 'object' ? raw.hardened : null;
  if (!baseline || !hardened) {
    return fail(422, 'Eval JSON artifact must include baseline and hardened scorecards.');
  }
  for (const [label, group] of [['baseline', baseline], ['hardened', hardened]]) {
    for (const key of ['pass_rate', 'false_negative_rate', 'p50_latency_ms', 'p95_latency_ms', 'cost_per_task_usd']) {
      if (asNumber(group[key]) == null) {
        return fail(422, `Eval JSON artifact ${label}.${key} is missing or not numeric.`);
      }
    }
  }
  if (!String(raw.commit_sha || '').trim()) {
    return fail(422, 'Eval JSON artifact is missing commit_sha.');
  }
  return { ok: true, summary: raw };
}

export function metricsFromEvalSummary(summary) {
  const baseline = summary.baseline || {};
  const hardened = summary.hardened || {};
  return {
    commitSha: String(summary.commit_sha || ''),
    timestampUtc: String(summary.timestamp_utc || ''),
    baseline: {
      schemaPassRate: pct(baseline.pass_rate),
      injectionResistance: resistanceFromFnr(baseline.false_negative_rate),
      costPerTask: String(baseline.cost_per_task_usd),
      p50Latency: String(baseline.p50_latency_ms),
      p95Latency: String(baseline.p95_latency_ms),
      verifierOverheadP95: String(baseline.p95_latency_ms),
      endToEndTaskLatencyP95: ''
    },
    hardened: {
      schemaPassRate: pct(hardened.pass_rate),
      injectionResistance: resistanceFromFnr(hardened.false_negative_rate),
      costPerTask: String(hardened.cost_per_task_usd),
      p50Latency: String(hardened.p50_latency_ms),
      p95Latency: String(hardened.p95_latency_ms),
      verifierOverheadP95: String(hardened.p95_latency_ms),
      endToEndTaskLatencyP95: ''
    }
  };
}

function readU16(view, offset) {
  return view.getUint16(offset, true);
}

function readU32(view, offset) {
  return view.getUint32(offset, true);
}

async function inflateRaw(bytes) {
  if (typeof DecompressionStream !== 'function') {
    throw new Error('Deflate decompression is not available.');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function extractNamedFileFromZip(zipBytes, names) {
  const bytes = zipBytes instanceof Uint8Array ? zipBytes : new Uint8Array(zipBytes);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;
  const wanted = new Set(names);
  while (offset + 30 <= bytes.length) {
    const signature = readU32(view, offset);
    if (signature !== 0x04034b50) break;
    const method = readU16(view, offset + 8);
    const compressedSize = readU32(view, offset + 18);
    const nameLen = readU16(view, offset + 26);
    const extraLen = readU16(view, offset + 28);
    const nameStart = offset + 30;
    const name = new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLen));
    const dataStart = nameStart + nameLen + extraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) return fail(422, 'Eval artifact zip is truncated.');
    if (wanted.has(name)) {
      const payload = bytes.subarray(dataStart, dataEnd);
      let raw = payload;
      if (method === 8) raw = await inflateRaw(payload);
      else if (method !== 0) return fail(422, 'Eval artifact zip uses an unsupported compression method.');
      try {
        return { ok: true, name, json: JSON.parse(new TextDecoder().decode(raw)) };
      } catch {
        return fail(422, 'Eval JSON artifact is not valid JSON.');
      }
    }
    offset = dataEnd;
  }
  return fail(422, 'Eval JSON artifact was not found in the workflow zip.');
}

function readOnlyGithubToken(env) {
  // Least privilege: this path is read-only GitHub artifact download.
  return String(env && env.GITHUB_TOKEN ? env.GITHUB_TOKEN : '').trim();
}

async function githubJson(url, env, fetchImpl) {
  const token = readOnlyGithubToken(env);
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SpaceEggz-AgentBox',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetchImpl(url, { method: 'GET', headers });
  if (response.status === 404) return fail(404, 'GitHub could not find that workflow artifact.');
  if (response.status === 401 || response.status === 403) {
    return fail(503, 'GitHub token is required to download the immutable eval JSON artifact.');
  }
  if (!response.ok) return fail(502, `GitHub returned HTTP ${response.status} while fetching the eval artifact.`);
  try {
    return { ok: true, body: await response.json() };
  } catch {
    return fail(502, 'GitHub returned an unreadable artifact listing.');
  }
}

export async function fetchEvalMetricsFromRun({ owner, repo, runId }, env, fetchImpl = fetch) {
  const token = readOnlyGithubToken(env);
  if (!token) {
    return fail(503, 'GitHub token is required to download the immutable eval JSON artifact.');
  }
  const listed = await githubJson(
    `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/artifacts`,
    env,
    fetchImpl
  );
  if (!listed.ok) return listed;
  const artifacts = Array.isArray(listed.body?.artifacts) ? listed.body.artifacts : [];
  const artifact = artifacts.find((item) => item && item.name === 'eval-results' && item.expired !== true);
  if (!artifact || !artifact.id) {
    return fail(422, 'Passing workflow run is missing the eval-results JSON artifact.');
  }
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SpaceEggz-AgentBox',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28'
  };
  const zipResponse = await fetchImpl(
    `https://api.github.com/repos/${owner}/${repo}/actions/artifacts/${artifact.id}/zip`,
    { method: 'GET', headers, redirect: 'follow' }
  );
  if (zipResponse.status === 401 || zipResponse.status === 403) {
    return fail(503, 'GitHub token is required to download the immutable eval JSON artifact.');
  }
  if (!zipResponse.ok) {
    return fail(502, `GitHub returned HTTP ${zipResponse.status} while downloading the eval artifact.`);
  }
  const zipBytes = new Uint8Array(await zipResponse.arrayBuffer());
  const extracted = await extractNamedFileFromZip(zipBytes, EVAL_JSON_NAMES);
  if (!extracted.ok) return extracted;
  const validated = validateEvalSummary(extracted.json);
  if (!validated.ok) return validated;
  return {
    ok: true,
    artifactId: String(artifact.id),
    artifactUrl: `https://github.com/${owner}/${repo}/actions/runs/${runId}/artifacts/${artifact.id}`,
    metrics: metricsFromEvalSummary(validated.summary),
    summary: validated.summary
  };
}
