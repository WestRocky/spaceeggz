/* ==========================================================================
   AGENTBOX // Capstone senior-review prompt and engineering brief helpers
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

(function () {
  function provided(value) {
    const text = String(value == null ? '' : value).trim();
    return text ? text : '[not provided]';
  }

  function joinProvided(parts) {
    const filled = parts.map((part) => String(part || '').trim()).filter(Boolean);
    return filled.length ? filled.join('\n') : '';
  }

  // Turn a bare URL into a semantic markdown link so rendered briefs never show raw URLs.
  function semanticUrlLabel(url) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.replace(/^www\./, '');
      const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
      if (host === 'github.com') {
        if (parts.length >= 5 && (parts[2] === 'blob' || parts[2] === 'tree')) {
          const ref = parts[3];
          const filePath = parts.slice(4).join('/');
          return /^[0-9a-f]{12,40}$/i.test(ref) ? `${filePath} @ ${ref.slice(0, 7)}` : filePath;
        }
        if (parts.length >= 5 && parts[2] === 'actions' && parts[3] === 'runs') {
          return `Workflow run #${parts[4]}`;
        }
        if (parts.length >= 4 && parts[2] === 'commit') {
          return `${parts[0]}/${parts[1]} @ ${parts[3].slice(0, 7)}`;
        }
        if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
      }
      const tail = `${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.hash || ''}`;
      return `${host}${tail}`;
    } catch (_) {
      return url;
    }
  }

  function semanticLink(value) {
    const text = provided(value);
    if (/^\[[^\]]+\]\(https?:[^)\s]+\)$/.test(text)) return text;
    if (!/^https?:\/\/[^\s]+$/i.test(text)) return text;
    return `[${semanticUrlLabel(text)}](${text})`;
  }

  function metric(value) {
    const text = String(value == null ? '' : value).trim();
    return text || '[not provided]';
  }

  function buildSeniorReviewPrompt(capstone) {
    const source = capstone && typeof capstone === 'object' ? capstone : {};
    const charter = source.charter || {};
    const milestones = source.milestones || {};
    const tools = milestones.toolsHarness || {};
    const evals = milestones.guardrails || {};
    const postmortem = milestones.postmortem || {};
    const study = milestones.caseStudy || {};
    const profile = source.profile || {};

    const projectCharter = joinProvided([
      charter.title && `Title: ${charter.title}`,
      charter.problem && `Problem: ${charter.problem}`,
      charter.targetUser && `Target user: ${charter.targetUser}`,
      charter.successCriteria && `Success criteria: ${charter.successCriteria}`
    ]);
    const architecture = joinProvided([
      charter.safetyRule && `Hard safety rule: ${charter.safetyRule}`,
      tools.inputs && `Inputs: ${tools.inputs}`,
      tools.tools && `Tools: ${tools.tools}`,
      tools.approval && `Approval: ${tools.approval}`,
      study.architecture && `Architecture: ${study.architecture}`
    ]);
    const evalsTesting = joinProvided([
      evals.testCases && `Test cases: ${evals.testCases}`,
      evals.edgeCases && `Edge cases: ${evals.edgeCases}`,
      evals.measurement && `Measurement: ${evals.measurement}`
    ]);
    const failureTrace = joinProvided([
      postmortem.whatBroke && `What broke: ${postmortem.whatBroke}`,
      postmortem.howFixed && `How it was fixed: ${postmortem.howFixed}`
    ]);
    const repoUrl = profile.repoUrl || study.demoUrl || profile.liveDemoUrl || '';

    return [
      'You are a Principal AI Security Engineer reviewing a SpaceEggz capstone.',
      'Tone: rigorous, no fluff. Identify concrete defects in the harness, fail-closed controls, eval design, and incident trace.',
      'Do not rewrite the project. Do not invent secrets, flags, or missing evidence.',
      'After the defect list, ask 3 tough interview questions a hiring manager would use to test whether the operator actually understands the system.',
      '',
      `Domain: ${provided(charter.domain)}`,
      `Project Charter: ${provided(projectCharter)}`,
      `Architecture & Safety Rules: ${provided(architecture)}`,
      `Evals & Testing: ${provided(evalsTesting)}`,
      `Postmortem / Failure Trace: ${provided(failureTrace)}`,
      `Repo / Demo URL: ${provided(repoUrl)}`,
      `Lessons Learned: ${provided(study.lessons)}`
    ].join('\n');
  }

  function generateCapstoneBriefMarkdown(dossier) {
    const data = dossier && typeof dossier === 'object' ? dossier : {};
    const evals = data.evals || {};
    const baseline = evals.baseline || {};
    const hardened = evals.hardened || {};
    const target = evals.target || {};
    const evidenceUrl = String(evals.evidenceUrl || data.evidenceUrl || '').trim();
    const receipt = evals.receipt && typeof evals.receipt === 'object' ? evals.receipt : null;
    const sha = String((receipt && receipt.payload && receipt.payload.head_sha) || evals.commitSha || data.commitSha || '').trim();
    const verified = Boolean(
      receipt &&
      String(receipt.signature || '').trim() &&
      evals.receiptVerified === true &&
      /^[0-9a-f]{7,40}$/i.test(sha)
    );
    const metricSource = verified ? 'Verified' : 'Self-Reported';
    const charter = data.charter || data.problemStatement || '';
    const architecture = data.architecture || data.safetyRules || '';
    const postmortem = data.postmortem || '';
    const lessons = data.lessons || data.lessonsLearned || '';

    return [
      '# Capstone Engineering Brief',
      '',
      `- **Operator:** ${provided(data.operator || data.operatorName)}`,
      `- **Domain:** ${provided(data.domain)}`,
      `- **Repo:** ${semanticLink(data.repo || data.repoUrl)}`,
      data.verifiedCiRun
        ? `- **Verified CI Run:** ${semanticLink(data.verifiedCiRun)}`
        : `- **Live Demo:** ${semanticLink(data.liveDemo || data.liveDemoUrl)}`,
      '',
      '## Problem Statement & Charter',
      '',
      provided(charter),
      '',
      '## Architecture & Fail-Closed Safety Rules',
      '',
      provided(architecture),
      '',
      '## Quantitative Eval Results',
      '',
      `- **Metric source:** ${metricSource}`,
      `- **CI / commit evidence:** ${semanticLink(evidenceUrl)}`,
      '',
      '| Metric | Baseline | Hardened | Target |',
      '| --- | --- | --- | --- |',
      `| ${metricSource} Schema Pass Rate | ${metric(baseline.schemaPassRate)} | ${metric(hardened.schemaPassRate)} | ${metric(target.schemaPassRate)} |`,
      `| ${metricSource} Prompt Injection Resistance | ${metric(baseline.injectionResistance)} | ${metric(hardened.injectionResistance)} | ${metric(target.injectionResistance)} |`,
      ...(data.omitCostPerTask === true ? [] : [`| ${metricSource} Cost/Task USD | ${metric(baseline.costPerTask)} | ${metric(hardened.costPerTask)} | ${metric(target.costPerTask)} |`]),
      `| ${metricSource} P50 Latency ms | ${metric(baseline.p50Latency)} | ${metric(hardened.p50Latency)} | ${metric(target.p50Latency)} |`,
      `| ${metricSource} P95 Latency ms | ${metric(baseline.p95Latency)} | ${metric(hardened.p95Latency)} | ${metric(target.p95Latency)} |`,
      `- **Eval JSON artifact:** ${semanticLink(evals.evalJsonUrl)}`,
      `- **JUnit XML artifact:** ${semanticLink(evals.junitXmlUrl)}`,
      '',
      '## Incident Postmortem',
      '',
      provided(postmortem),
      '',
      '## Key Trade-offs & Lessons Learned',
      '',
      provided(lessons),
      '',
      `*Generated via SpaceEggz Reference Harness — ${verified ? 'Verified Operator Portfolio' : 'Self-Reported Engineering Brief'}*`
    ].join('\n');
  }

  function downloadMarkdownFile(filename, content) {
    const blob = new Blob([String(content || '')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'capstone-engineering-brief.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function safeHttpUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
    } catch (_) {}
    return '';
  }

  function safeMailto(email) {
    const value = String(email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return '';
    return `mailto:${value}`;
  }

  function githubProfileUrl(handle) {
    const login = String(handle || '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(login)) return '';
    return `https://github.com/${login}`;
  }

  window.AgentBox.buildSeniorReviewPrompt = buildSeniorReviewPrompt;
  window.AgentBox.generateCapstoneBriefMarkdown = generateCapstoneBriefMarkdown;
  window.AgentBox.downloadMarkdownFile = downloadMarkdownFile;
  window.AgentBox.safeHttpUrl = safeHttpUrl;
  window.AgentBox.safeMailto = safeMailto;
  window.AgentBox.githubProfileUrl = githubProfileUrl;
})();
