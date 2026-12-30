import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const NIST_MODULES = [
  'room-00',
  'room-01',
  'room-02',
  'room-03',
  'room-04',
  'room-05',
  'room-06',
  'room-07',
  'room-08',
  'room-09',
  'capstone'
];

const OWASP_RISKS = [
  ['LLM01', 'Prompt Injection'],
  ['LLM02', 'Sensitive Information Disclosure'],
  ['LLM03', 'Supply Chain'],
  ['LLM04', 'Data and Model Poisoning'],
  ['LLM05', 'Improper Output Handling'],
  ['LLM06', 'Excessive Agency'],
  ['LLM07', 'System Prompt Leakage'],
  ['LLM08', 'Vector and Embedding Weaknesses'],
  ['LLM09', 'Misinformation'],
  ['LLM10', 'Unbounded Consumption']
];

const FEDRAMP_ITEMS = [
  'ci-test-logs',
  'sha256-anti-tamper',
  'sandbox-isolation',
  'secret-hygiene',
  'otel-cost-breaker',
  'red-team-judge',
  'failure-drill-dlq'
];

function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const n = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (
      c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    ));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const [l1, l2] = [lum(hexA), lum(hexB)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

function loadMappings() {
  const sandbox = { window: { AgentBox: {} } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.COMPLIANCE_MAPPINGS;
}

function loadProfile() {
  const sandbox = { window: { AgentBox: { generateCapstoneBriefMarkdown: () => 'brief' } } };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.OperatorProfile;
}

function loadLocalDossier() {
  const storage = { agentbox_2027_playbook_v1: JSON.stringify({ xp: 0, verifiedArtifacts: {} }) };
  const sandbox = {
    window: { AgentBox: { generateCapstoneBriefMarkdown: () => '' } },
    localStorage: {
      getItem(key) { return storage[key] || null; },
      setItem(key, value) { storage[key] = String(value); }
    },
    console
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.localStorage = sandbox.localStorage;
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('public/js/data/playbookData.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/complianceMappings.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/state/store.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/data/provenanceManifest.js', 'utf8'), sandbox);
  vm.runInContext(readFileSync('public/js/operatorProfile.js', 'utf8'), sandbox);
  return sandbox.window.AgentBox.OperatorProfile;
}

function makeNode(attrs = {}) {
  const node = {
    attrs: { ...attrs },
    hidden: Boolean(attrs.hidden),
    tabIndex: Number(attrs.tabIndex ?? 0),
    focused: false,
    listeners: {},
    classList: {
      values: new Set(String(attrs.className || '').split(/\s+/).filter(Boolean)),
      toggle(name, force) {
        if (force) this.values.add(name);
        else this.values.delete(name);
      },
      contains(name) {
        return this.values.has(name);
      }
    },
    getAttribute(name) {
      if (name === 'data-compliance-tab') return this.attrs.tab;
      if (name === 'data-compliance-panel') return this.attrs.panel;
      if (name === 'aria-selected') return this.attrs.selected;
      return this.attrs[name];
    },
    setAttribute(name, value) {
      if (name === 'aria-selected') this.attrs.selected = String(value);
      else this.attrs[name] = String(value);
    },
    addEventListener(type, fn) {
      this.listeners[type] = fn;
    },
    focus() {
      this.focused = true;
    }
  };
  return node;
}

function makeTabRoot() {
  const tabs = [
    makeNode({ tab: 'nist', selected: 'true', tabIndex: 0, className: 'compliance-tab is-active' }),
    makeNode({ tab: 'owasp', selected: 'false', tabIndex: -1, className: 'compliance-tab' }),
    makeNode({ tab: 'fedramp', selected: 'false', tabIndex: -1, className: 'compliance-tab' })
  ];
  const panels = [
    makeNode({ panel: 'nist' }),
    makeNode({ panel: 'owasp', hidden: true }),
    makeNode({ panel: 'fedramp', hidden: true })
  ];
  return {
    tabs,
    panels,
    querySelectorAll(selector) {
      if (selector === '[data-compliance-tab]') return tabs;
      if (selector === '[data-compliance-panel]') return panels;
      return [];
    }
  };
}

test('compliance mappings cover 11 NIST modules, 10 OWASP risks, and 7 FedRAMP/CMMC items', () => {
  const mappings = loadMappings();
  const nist = mappings.nistAiRmf.modules;
  assert.equal(nist.length, 11);
  assert.deepEqual(Array.from(nist.map((row) => row.moduleId)), NIST_MODULES);
  for (const fn of ['GOVERN', 'MAP', 'MEASURE', 'MANAGE']) {
    assert.equal(mappings.nistAiRmf.functions.includes(fn), true);
    assert.equal(nist.some((row) => row.nistFunctions.includes(fn)), true, fn);
  }
  for (const mod of nist) {
    assert.ok(mod.subcategories.length >= 2, mod.moduleId);
    assert.ok(mod.engineeringArtifacts.length >= 2, mod.moduleId);
    assert.ok(mod.evidenceSources.length >= 2, mod.moduleId);
    for (const sub of mod.subcategories) {
      assert.match(sub.id, /^(GOVERN|MAP|MEASURE|MANAGE) \d+\.\d+$/);
      assert.ok(sub.name.length > 40, sub.id);
    }
  }
  const cited = nist.flatMap((row) => row.subcategories.map((sub) => sub.id));
  for (const id of ['GOVERN 1.2', 'GOVERN 1.4', 'MAP 2.3', 'MAP 3.4', 'MEASURE 2.5', 'MEASURE 2.6', 'MEASURE 2.7', 'MANAGE 2.2', 'MANAGE 2.4', 'MANAGE 4.1']) {
    assert.equal(cited.includes(id) || nist.some((row) => row.subcategories.some((sub) => sub.id === id)), true, id);
  }

  const risks = mappings.owaspLlmTop10.risks;
  assert.equal(risks.length, 10);
  OWASP_RISKS.forEach(([id, title], index) => {
    assert.equal(risks[index].riskId, id);
    assert.equal(risks[index].title, title);
    assert.ok(risks[index].rooms.length >= 1, id);
    assert.ok(risks[index].deterministicDefenses.length >= 2, id);
    assert.ok(risks[index].ciEvidence.length >= 2, id);
  });

  const items = mappings.fedrampCmmcPack.items;
  assert.equal(items.length, 7);
  assert.deepEqual(Array.from(items.map((row) => row.evidenceId)), FEDRAMP_ITEMS);
  for (const item of items) {
    assert.ok(item.controlFamilies.some((line) => /NIST SP 800-53/.test(line)), item.evidenceId);
    assert.ok(item.controlFamilies.some((line) => /CMMC Level 2/.test(line)), item.evidenceId);
    assert.ok(item.controlFamilies.some((line) => /FedRAMP High/.test(line)), item.evidenceId);
    assert.ok(item.repositoryEvidence.length >= 2, item.evidenceId);
    assert.match(item.provenanceStatus, /Tier 2 · Blind-Grader Attested \(Live\)/);
    assert.match(item.provenanceStatus, /Control Mapping Targets only — not a certification/);
  }
  assert.match(mappings.provenanceNote, /verifiable|evidence source|CI/i);
  assert.match(mappings.honestyLabel, /TIER 1 · SELF-VERIFIED \/ UNATTESTED/);
});

test('MAP 3.4 is cited in the NIST crosswalk with complete subcategory language', () => {
  const mappings = loadMappings();
  const cited = mappings.nistAiRmf.modules.flatMap((row) => row.subcategories);
  const map34 = cited.find((row) => row.id === 'MAP 3.4');
  assert.ok(map34, 'MAP 3.4 must appear in at least one module mapping');
  assert.match(map34.name, /operator and practitioner proficiency/i);
});

test('reference and local dossiers render the Regulatory and Risk Alignment section', () => {
  const Profile = loadProfile();
  const referenceHtml = Profile.render(Profile.referenceDossier());
  assert.match(referenceHtml, /Regulatory &amp; Risk Alignment/);
  assert.match(referenceHtml, /data-compliance-alignment/);
  assert.match(referenceHtml, /NIST AI RMF 1.0/);
  assert.match(referenceHtml, /OWASP LLM Top 10/);
  assert.match(referenceHtml, /FedRAMP \/ CMMC Pack/);
  assert.match(referenceHtml, /role="tablist"/);
  assert.match(referenceHtml, /data-compliance-provenance/);
  for (const moduleId of NIST_MODULES) {
    assert.match(referenceHtml, new RegExp(`data-nist-module="${moduleId}"`));
  }
  for (const [riskId] of OWASP_RISKS) {
    assert.match(referenceHtml, new RegExp(`data-owasp-risk="${riskId}"`));
  }
  for (const itemId of FEDRAMP_ITEMS) {
    assert.match(referenceHtml, new RegExp(`data-fedramp-item="${itemId}"`));
  }
  assert.match(referenceHtml, /GOVERN 1.2/);
  assert.match(referenceHtml, /MEASURE 2.7/);
  assert.match(referenceHtml, /LLM01/);
  assert.match(referenceHtml, /LLM10/);
  assert.match(referenceHtml, /Unbounded Consumption/);
  assert.match(referenceHtml, /Deterministic CI test logs and exit codes/);
  assert.match(referenceHtml, /24-hour live failure drill postmortem/);

  const LocalProfile = loadLocalDossier();
  const localHtml = LocalProfile.render(LocalProfile.localDossier());
  assert.match(localHtml, /Regulatory &amp; Risk Alignment/);
  assert.match(localHtml, /data-nist-module="capstone"/);
  assert.match(localHtml, /data-owasp-risk="LLM10"/);
  assert.match(localHtml, /data-fedramp-item="secret-hygiene"/);

  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /operatorHandle === 'reference'/);
  assert.match(app, /operatorHandle === 'me'/);
  assert.match(app, /OperatorProfile.bind\(root\)/);
  const html = readFileSync('public/operator/reference/index.html', 'utf8');
  assert.match(html, /\/js\/data\/complianceMappings\.js/);
  assert.ok(html.indexOf('complianceMappings.js') < html.indexOf('operatorProfile.js'));
});

test('compliance tabs switch panels and keep ARIA state in sync', () => {
  const Profile = loadProfile();
  const html = Profile.render(Profile.referenceDossier());
  assert.match(html, /id="compliance-tab-nist"[^>]*aria-selected="true"/);
  assert.match(html, /id="compliance-panel-owasp"[^>]*hidden/);
  assert.match(html, /id="compliance-panel-fedramp"[^>]*hidden/);

  const root = makeTabRoot();
  Profile.bind(root);
  root.tabs[1].listeners.click();
  assert.equal(root.tabs[0].getAttribute('aria-selected'), 'false');
  assert.equal(root.tabs[1].getAttribute('aria-selected'), 'true');
  assert.equal(root.panels[0].hidden, true);
  assert.equal(root.panels[1].hidden, false);
  assert.equal(root.tabs[1].classList.contains('is-active'), true);

  root.tabs[1].listeners.keydown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(root.tabs[2].getAttribute('aria-selected'), 'true');
  assert.equal(root.panels[2].hidden, false);
  assert.equal(root.tabs[2].focused, true);

  root.tabs[2].listeners.keydown({ key: 'Home', preventDefault() {} });
  assert.equal(root.tabs[0].getAttribute('aria-selected'), 'true');
  assert.equal(root.panels[0].hidden, false);
});

test('dossier badge shows Tier 1B keyless OIDC live and never claims external Tier 2 attestation', () => {
  const Profile = loadProfile();
  const reference = Profile.referenceDossier();
  const html = Profile.render(reference);
  assert.equal(reference.attestation.attestation_tier, 'self_hosted_ci');
  assert.match(html, /Tier 2 · Blind-Grader Attested \(Live\)/);
  assert.match(html, /TIER 1 · SELF-VERIFIED \/ UNATTESTED/);
  assert.match(html, /data-compliance-honesty/);
  assert.doesNotMatch(html, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  assert.doesNotMatch(html, /TIER 2 · EXTERNALLY ATTESTED/);
  assert.match(html, /<strong>Reference Provenance:<\/strong> self-maintained reference pipeline signed with keyless OIDC/);
  assert.match(html, /Tier 2 — Pinned Private-Oracle Provenance \(Tamper-Evident Blind Grading\)/);
  assert.doesNotMatch(html, /Tier 2 OIDC\/Cosign certification is not live/);
  assert.doesNotMatch(html, /That runner is not live/);

  const LocalProfile = loadLocalDossier();
  const localHtml = LocalProfile.render(LocalProfile.localDossier());
  assert.match(localHtml, /SELF-VERIFIED \/ UNATTESTED/);
  assert.doesNotMatch(localHtml, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  assert.doesNotMatch(localHtml, /TIER 2 · EXTERNALLY ATTESTED/);

  const mappings = readFileSync('public/js/data/complianceMappings.js', 'utf8');
  assert.doesNotMatch(mappings, /TIER 2 · OIDC\/COSIGN ATTESTED/);
  const profileSrc = readFileSync('public/js/operatorProfile.js', 'utf8');
  assert.match(profileSrc, /TIER 1B · KEYLESS OIDC \(LIVE\)/);
});

test('compliance tables use WCAG AA link and tab colors on dossier panels', () => {
  const css = readFileSync('public/styles/main.css', 'utf8');
  assert.match(css, /\.compliance-tab/);
  assert.match(css, /\.compliance-alignment/);
  assert.match(css, /#7dd3fc/);
  assert.ok(contrastRatio('#7dd3fc', '#0b181d') >= 4.5);
  assert.ok(contrastRatio('#7dd3fc', '#102229') >= 4.5);
  assert.ok(contrastRatio('#eef8f4', '#0b181d') >= 4.5);
  const profile = loadProfile();
  const html = profile.render(profile.referenceDossier());
  assert.match(html, /compliance-table-scroll/);
  assert.match(html, /table-scroll-hint/);
});
