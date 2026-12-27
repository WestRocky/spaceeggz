import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadProfile() {
  const sandbox = {
    window: {
      AgentBox: {
        DATA: { rooms: [] },
        Store: {
          getState: () => ({ xp: 320, streakDays: 4, verifiedArtifacts: {}, unlockedBadges: {} }),
          getRankInfo: () => ({ current: { name: 'Observer', badge: '' } })
        },
        Auth: { getUser: () => null }
      }
    }
  };
  vm.createContext(sandbox);
  for (const f of ['public/js/data/provenanceManifest.js', 'public/js/copyGuard.js', 'public/js/data/complianceMappings.js', 'public/js/data/referenceTelemetry.js', 'public/js/capstoneHelpers.js', 'public/js/operatorProfile.js']) {
    vm.runInContext(readFileSync(f, 'utf8'), sandbox);
  }
  return sandbox.window.AgentBox.OperatorProfile;
}

test('reference dossier live benchmark uses one 6-column table and a one-line footnote', () => {
  const profile = loadProfile();
  const html = profile.render(profile.referenceDossier());
  const card = html.match(/<section class="panel live-benchmark-card"[\s\S]*?<\/section>/)[0];
  const headers = [...card.matchAll(/<th>([^<]+)<\/th>/g)].map((m) => m[1]);
  assert.deepEqual(headers, [
    'Suite',
    'Latency (P50 / P95 / P99)',
    'Avg Tokens (In / Out)',
    'Schema Pass',
    'Adversarial Block',
    'Cost / 1K Runs'
  ]);
  assert.equal((card.match(/<table/g) || []).length, 1);
  assert.match(card, /Structured Agentic \(n=100\)/);
  assert.match(card, /Ingress Binary Gate \(n=100\)/);
  assert.match(card, /1015\.5 \/ 1236 \/ 1353 ms/);
  assert.match(card, /242\.0 \/ 500\.0 \/ 1020\.0 ms/);
  assert.match(card, /251\.9 \/ 186\.9/);
  assert.match(card, /107\.9 \/ 2\.0/);
  assert.match(card, /<td>97%<\/td>/);
  assert.match(card, /94% struct · 0 ALLOW/);
  assert.match(card, /<td>\$0\.0831<\/td>/);
  assert.match(card, /<td>\$0\.0056<\/td>/);
  assert.match(card, /data-live-benchmark-footnote/);
  assert.match(card, /3 upstream safety refusals · 0 adversarial ALLOW · 0 429 retries · 100% HTTP success/);
  assert.doesNotMatch(card, /<th>P50 Latency<\/th>/);
  assert.doesNotMatch(card, /<th>Avg Completion Tokens<\/th>/);
});
