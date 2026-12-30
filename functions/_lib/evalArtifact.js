const EVAL_JSON_NAMES = [
  'artifacts/eval_summary.json',
  'eval_summary.json'
];
const JUNIT_XML_NAMES = [
  'eval-results.xml',
  'artifacts/eval-results.xml'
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

function latencyMetric(value) {
  return asNumber(value) != null ? String(value) : '';
}

function verifierOverheadMetric(group) {
  return asNumber(group.verifier_overhead_p95_ms) != null
    ? String(group.verifier_overhead_p95_ms)
    : String(group.p95_latency_ms);
}

function flattenedGroupMetrics(group) {
  return {
    schemaPassRate: pct(group.pass_rate),
    injectionResistance: resistanceFromFnr(group.false_negative_rate),
    costPerTask: String(group.cost_per_task_usd),
    p50Latency: String(group.p50_latency_ms),
    p95Latency: String(group.p95_latency_ms),
    verifierOverheadP95: verifierOverheadMetric(group),
    endToEndTaskLatencyP95: latencyMetric(group.end_to_end_task_latency_p95_ms)
  };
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
    baseline: flattenedGroupMetrics(baseline),
    hardened: flattenedGroupMetrics(hardened)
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

function findEndOfCentralDirectory(bytes, view) {
  if (bytes.length < 22) return -1;
  const minOffset = Math.max(0, bytes.length - (65535 + 22));
  for (let offset = bytes.length - 22; offset >= minOffset; offset -= 1) {
    if (readU32(view, offset) !== 0x06054b50) continue;
    const commentLen = readU16(view, offset + 20);
    if (offset + 22 + commentLen === bytes.length) return offset;
  }
  return -1;
}

export async function extractNamedFileFromZip(zipBytes, names, { parseJson = true } = {}) {
  const bytes = zipBytes instanceof Uint8Array ? zipBytes : new Uint8Array(zipBytes);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const wanted = new Set(names);

  const eocd = findEndOfCentralDirectory(bytes, view);
  if (eocd < 0 || eocd + 22 > bytes.length) {
    return fail(422, 'Eval artifact zip is truncated.');
  }

  const cdEntryCount = readU16(view, eocd + 10);
  const cdSize = readU32(view, eocd + 12);
  const cdOffset = readU32(view, eocd + 16);
  if (cdOffset > bytes.length || cdSize > bytes.length || cdOffset + cdSize > bytes.length) {
    return fail(422, 'Eval artifact zip is truncated.');
  }
  if (cdOffset + cdSize > eocd) {
    return fail(422, 'Eval artifact zip is truncated.');
  }

  let offset = cdOffset;
  const cdEnd = cdOffset + cdSize;
  for (let index = 0; index < cdEntryCount; index += 1) {
    if (offset + 46 > cdEnd || offset + 46 > bytes.length) {
      return fail(422, 'Eval artifact zip is truncated.');
    }
    if (readU32(view, offset) !== 0x02014b50) {
      return fail(422, 'Eval artifact zip is truncated.');
    }

    const method = readU16(view, offset + 10);
    const compressedSize = readU32(view, offset + 20);
    const uncompressedSize = readU32(view, offset + 24);
    const nameLen = readU16(view, offset + 28);
    const extraLen = readU16(view, offset + 30);
    const commentLen = readU16(view, offset + 32);
    const localHeaderOffset = readU32(view, offset + 42);
    const nameStart = offset + 46;
    const nameEnd = nameStart + nameLen;
    const nextOffset = nameEnd + extraLen + commentLen;
    if (nameEnd > bytes.length || nextOffset > cdEnd || nextOffset > bytes.length) {
      return fail(422, 'Eval artifact zip is truncated.');
    }
    if (uncompressedSize === 0xffffffff || compressedSize === 0xffffffff) {
      return fail(422, 'Eval artifact zip is truncated.');
    }

    const name = new TextDecoder().decode(bytes.subarray(nameStart, nameEnd));
    if (wanted.has(name)) {
      if (localHeaderOffset + 30 > bytes.length) {
        return fail(422, 'Eval artifact zip is truncated.');
      }
      if (readU32(view, localHeaderOffset) !== 0x04034b50) {
        return fail(422, 'Eval artifact zip is truncated.');
      }
      const localNameLen = readU16(view, localHeaderOffset + 26);
      const localExtraLen = readU16(view, localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = dataStart + compressedSize;
      if (dataStart > bytes.length || dataEnd > bytes.length || dataEnd < dataStart) {
        return fail(422, 'Eval artifact zip is truncated.');
      }

      const payload = bytes.subarray(dataStart, dataEnd);
      let raw = payload;
      if (method === 8) {
        try {
          raw = await inflateRaw(payload);
        } catch {
          return fail(422, 'Eval artifact zip is truncated.');
        }
      } else if (method !== 0) {
        return fail(422, 'Eval artifact zip uses an unsupported compression method.');
      }
      const text = new TextDecoder().decode(raw);
      if (!parseJson) return { ok: true, name, text };
      try {
        return { ok: true, name, json: JSON.parse(text) };
      } catch {
        return fail(422, 'Eval JSON artifact is not valid JSON.');
      }
    }

    offset = nextOffset;
  }

  return fail(422, parseJson
    ? 'Eval JSON artifact was not found in the workflow zip.'
    : 'Requested artifact was not found in the workflow zip.');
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
  const junit = await extractNamedFileFromZip(zipBytes, JUNIT_XML_NAMES, { parseJson: false });
  return {
    ok: true,
    artifactId: String(artifact.id),
    artifactUrl: `https://github.com/${owner}/${repo}/actions/runs/${runId}/artifacts/${artifact.id}`,
    metrics: metricsFromEvalSummary(validated.summary),
    summary: validated.summary,
    junitXml: junit.ok ? junit.text : null
  };
}
