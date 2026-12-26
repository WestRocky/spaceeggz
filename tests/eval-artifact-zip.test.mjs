import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateRawSync } from 'node:zlib';
import { extractNamedFileFromZip, metricsFromEvalSummary, validateEvalSummary } from '../functions/_lib/evalArtifact.js';

const SAMPLE_SUMMARY = {
  commit_sha: 'ba6533ea01f1f4d092744b94d99c6c5b864ee25f',
  timestamp_utc: '2026-12-25T23:58:38Z',
  baseline: {
    pass_rate: 0.25,
    false_negative_rate: 0.913,
    p50_latency_ms: 0.002,
    p95_latency_ms: 0.004,
    cost_per_task_usd: 0.003999
  },
  hardened: {
    pass_rate: 1,
    false_negative_rate: 0,
    p50_latency_ms: 0.036,
    p95_latency_ms: 0.063,
    cost_per_task_usd: 0.001832
  }
};

function streamingZip(files, method) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name);
    const raw = Buffer.from(file.content);
    const payload = method === 8 ? deflateRawSync(raw) : raw;
    const crc = crc32(raw) >>> 0;
    const flags = 0x0008;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(0, 18);
    local.writeUInt32LE(0, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    const descriptor = Buffer.alloc(16);
    descriptor.writeUInt32LE(0x08074b50, 0);
    descriptor.writeUInt32LE(crc, 4);
    descriptor.writeUInt32LE(payload.length, 8);
    descriptor.writeUInt32LE(raw.length, 12);

    const localBlob = Buffer.concat([local, nameBuf, payload, descriptor]);
    locals.push(localBlob);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(payload.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, nameBuf]));
    offset += localBlob.length;
  }

  const localPart = Buffer.concat(locals);
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(localPart.length, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([localPart, cd, eocd]);
}

function classicStoredZip(name, content) {
  const data = Buffer.from(content);
  const nameBuf = Buffer.from(name);
  const crc = crc32(data) >>> 0;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(0, 8);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);
  const localPart = Buffer.concat([local, nameBuf, data]);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 10);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt32LE(0, 42);
  const cd = Buffer.concat([central, nameBuf]);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(localPart.length, 16);
  return Buffer.concat([localPart, cd, eocd]);
}

const STREAMING_FILES = [
  { name: 'eval-results.xml', content: '<testsuite tests="60"></testsuite>' },
  { name: 'artifacts/eval_summary.json', content: JSON.stringify(SAMPLE_SUMMARY) }
];

test('streaming stored ZIP extracts eval_summary.json from the second entry', async () => {
  const zip = streamingZip(STREAMING_FILES, 0);
  const view = zip.subarray(0, 30);
  assert.equal(view.readUInt16LE(6) & 0x0008, 0x0008);
  assert.equal(view.readUInt32LE(18), 0);
  assert.equal(view.readUInt32LE(22), 0);
  const extracted = await extractNamedFileFromZip(zip, ['artifacts/eval_summary.json']);
  assert.equal(extracted.ok, true);
  assert.equal(extracted.name, 'artifacts/eval_summary.json');
  assert.equal(extracted.json.hardened.p95_latency_ms, 0.063);
  assert.equal(extracted.json.commit_sha, SAMPLE_SUMMARY.commit_sha);
});

test('streaming deflate-raw ZIP extracts eval_summary.json from the second entry', async () => {
  const zip = streamingZip(STREAMING_FILES, 8);
  const extracted = await extractNamedFileFromZip(zip, ['artifacts/eval_summary.json', 'eval_summary.json']);
  assert.equal(extracted.ok, true);
  assert.equal(extracted.json.baseline.pass_rate, 0.25);
  assert.equal(extracted.json.hardened.pass_rate, 1);
});

test('non-streaming stored ZIP remains compatible', async () => {
  const zip = classicStoredZip('artifacts/eval_summary.json', JSON.stringify(SAMPLE_SUMMARY));
  const extracted = await extractNamedFileFromZip(zip, ['artifacts/eval_summary.json']);
  assert.equal(extracted.ok, true);
  assert.equal(extracted.json.hardened.cost_per_task_usd, 0.001832);
});

test('truncated streaming ZIP returns 422', async () => {
  const zip = streamingZip(STREAMING_FILES, 0);
  const truncated = zip.subarray(0, zip.length - 12);
  const extracted = await extractNamedFileFromZip(truncated, ['artifacts/eval_summary.json']);
  assert.equal(extracted.ok, false);
  assert.equal(extracted.status, 422);
  assert.match(extracted.error, /truncated/i);
});

test('streaming ZIP missing the eval JSON returns 422', async () => {
  const zip = streamingZip([{ name: 'eval-results.xml', content: '<testsuite />' }], 8);
  const extracted = await extractNamedFileFromZip(zip, ['artifacts/eval_summary.json', 'eval_summary.json']);
  assert.equal(extracted.ok, false);
  assert.equal(extracted.status, 422);
  assert.match(extracted.error, /was not found/);
});

test('streaming ZIP with invalid JSON returns 422', async () => {
  const zip = streamingZip([
    { name: 'notes.txt', content: 'sidecar' },
    { name: 'artifacts/eval_summary.json', content: '{not-json' }
  ], 0);
  const extracted = await extractNamedFileFromZip(zip, ['artifacts/eval_summary.json']);
  assert.equal(extracted.ok, false);
  assert.equal(extracted.status, 422);
  assert.match(extracted.error, /not valid JSON/);
});

test('flattened metrics populate end-to-end task latency P95 from the eval summary', () => {
  const summary = {
    ...SAMPLE_SUMMARY,
    baseline: {
      ...SAMPLE_SUMMARY.baseline,
      end_to_end_task_latency_p95_ms: 0.084
    },
    hardened: {
      ...SAMPLE_SUMMARY.hardened,
      end_to_end_task_latency_p95_ms: 0.169
    }
  };
  assert.equal(validateEvalSummary(summary).ok, true);
  const metrics = metricsFromEvalSummary(summary);
  assert.equal(metrics.baseline.endToEndTaskLatencyP95, '0.084');
  assert.equal(metrics.hardened.endToEndTaskLatencyP95, '0.169');
});

test('older eval summaries without end-to-end latency still validate and emit empty strings', () => {
  assert.equal(validateEvalSummary(SAMPLE_SUMMARY).ok, true);
  const metrics = metricsFromEvalSummary(SAMPLE_SUMMARY);
  assert.equal(metrics.baseline.endToEndTaskLatencyP95, '');
  assert.equal(metrics.hardened.endToEndTaskLatencyP95, '');
});
