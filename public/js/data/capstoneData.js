/* ==========================================================================
   AGENTBOX // Beginner Capstone starter examples and milestone prompts
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.CAPSTONE = {
  storageKey: 'spaceeggz-capstone-v1',
  intro: 'The capstone is building one agent repository and proving it with a verified CI run. Done means a verified GitHub Actions run of your repo. It is not a hosted-service deploy, and it is not a certificate. Use Python 3.12+, Git & GitHub Actions, JSON Schema / Pydantic, CLI debugging, and basic REST/LLM API error handling to design, test, and prove that repository in CI as you finish the rooms.',
  starters: [
    {
      id: 'inbox-triage',
      title: 'Inbox & Support Triage Helper',
      domain: 'Everyday Ops',
      blurb: 'Sorts incoming maintenance or support requests by urgency, drafts replies for human approval, and never sends automatically.',
      charter: {
        title: 'Inbox & Support Triage Helper',
        domain: 'Everyday Ops',
        problem: 'Support and maintenance requests pile up in one inbox, so urgent issues wait behind routine questions and replies take too long.',
        targetUser: 'A small ops lead or property manager who handles a shared support inbox.',
        successCriteria: 'New requests are labeled by urgency, a draft reply is ready for review, and nothing is sent until a person approves it.',
        safetyRule: 'Never send, archive, or close a customer message without explicit human approval.'
      }
    },
    {
      id: 'log-watchdog',
      title: 'Home Network & Log Watchdog',
      domain: 'Network Security',
      blurb: 'Summarizes suspicious login attempts or unknown devices from a log file into a plain-English morning brief.',
      charter: {
        title: 'Home Network & Log Watchdog',
        domain: 'Network Security',
        problem: 'Home router and login logs are noisy, so unusual devices or failed sign-ins are easy to miss until something goes wrong.',
        targetUser: 'A beginner home-lab operator who wants a calm morning security brief.',
        successCriteria: 'Each morning brief names unknown devices, failed logins, and anything that needs a human look, in plain English.',
        safetyRule: 'Never block a device, change firewall rules, or reset accounts without human approval.'
      }
    },
    {
      id: 'invoice-checker',
      title: 'Receipt & Invoice Sanity Checker',
      domain: 'SMB / Finance',
      blurb: 'Reads monthly vendor bills, flags duplicates or surprise price jumps, and exports a clean summary.',
      charter: {
        title: 'Receipt & Invoice Sanity Checker',
        domain: 'SMB / Finance',
        problem: 'Monthly vendor bills and receipts are easy to skim, so duplicate charges or surprise price jumps slip through.',
        targetUser: 'A freelancer or small-business owner reviewing monthly expenses.',
        successCriteria: 'The summary lists each bill, flags duplicates or price jumps, and a person can confirm the export before anything is filed.',
        safetyRule: 'Never pay, dispute, or submit a bill without human approval.'
      }
    },
    {
      id: 'study-synth',
      title: 'Study & Research Synthesizer',
      domain: 'Learning / Career',
      blurb: 'Turns messy notes, articles, or job descriptions into a structured study plan and practice quiz.',
      charter: {
        title: 'Study & Research Synthesizer',
        domain: 'Learning / Career',
        problem: 'Notes, articles, and job descriptions pile up faster than they can be turned into a clear study plan.',
        targetUser: 'A career-switcher or student preparing for interviews and new skills.',
        successCriteria: 'The learner gets a short study plan, key terms, and a practice quiz that matches the source material.',
        safetyRule: 'Never submit applications, post publicly, or email anyone from the study notes without human approval.'
      }
    },
    {
      id: 'meeting-followup',
      title: 'Meeting & Task Follow-Up Tracker',
      domain: 'Office / Team Productivity',
      blurb: 'Extracts action items, owners, and deadlines from meeting notes and flags anything overdue.',
      charter: {
        title: 'Meeting & Task Follow-Up Tracker',
        domain: 'Office / Team Productivity',
        problem: 'Meeting notes capture decisions, but action items, owners, and deadlines get lost before the next standup.',
        targetUser: 'A team lead who wants a reliable follow-up list after every meeting.',
        successCriteria: 'Each meeting produces a list of action items with owners and dates, and overdue items are flagged for review.',
        safetyRule: 'Never message teammates, reassign work, or mark tasks done without human approval.'
      }
    },
    {
      id: 'airgap-triage',
      title: 'Air-Gapped Document Triage',
      domain: 'Public-sector brief',
      briefOnly: true,
      blurb: 'Brief only: triage classified-style documents with RBAC and a cryptographic audit chain. No grader is claimed for this starter.',
      charter: {
        title: 'Air-Gapped Document Triage',
        domain: 'Public-sector brief',
        problem: 'Document triage in an air-gapped setting needs RBAC and a tamper-evident audit chain.',
        targetUser: 'A reviewer evaluating a learner-designed containment architecture.',
        successCriteria: 'The brief names roles, deny-by-default retrieval, and an append-only audit chain.',
        safetyRule: 'Never export documents or skip the audit chain. This starter is a brief only; no grader is claimed.'
      }
    },
    {
      id: 'ir-containment',
      title: 'Incident-Response Containment Agent',
      domain: 'Incident response brief',
      briefOnly: true,
      blurb: 'Brief only: contain an incident with blast-radius caps. No grader is claimed for this starter.',
      charter: {
        title: 'Incident-Response Containment Agent',
        domain: 'Incident response brief',
        problem: 'An autonomous containment agent can widen an incident if blast radius is unbounded.',
        targetUser: 'A reviewer evaluating containment limits and human approval.',
        successCriteria: 'The brief names blast-radius caps, fail-closed writes, and human approval for destructive actions.',
        safetyRule: 'Never isolate hosts or revoke credentials without explicit human approval. This starter is a brief only; no grader is claimed.'
      }
    }
  ],
  milestones: [
    {
      id: 'charter',
      number: 1,
      title: 'Capstone Charter',
      phase: 'Day 1 · Foundation',
      recommendedAfter: 'Room 00',
      recommendedRooms: 1,
      summary: 'Problem, user, success criteria, and safety boundary.',
      prompts: [
        'What everyday task is slow, messy, or easy to get wrong today?',
        'Who feels that pain, and what would “done well” look like for them?',
        'What is one action your agent must never take alone?'
      ],
      example: 'Example: “Sort support emails by urgency and draft a reply. Never send without my approval.”'
    },
    {
      id: 'toolsHarness',
      number: 2,
      title: 'Tools & Harness Design',
      phase: 'Rooms 01–02 · Harness & Skills',
      recommendedAfter: 'Room 01',
      recommendedRooms: 2,
      summary: 'Inputs, tools or data sources, and where human approval sits.',
      prompts: [
        'What does the agent read first: an inbox, a log file, notes, or bills?',
        'Which tools or files may it use, and which are off limits?',
        'Where does a person review the draft before anything happens?'
      ],
      example: 'Example: “Input: unread support emails. Tools: label + draft only. Approval: I click Send.”',
      fields: [
        { key: 'inputs', label: 'Inputs', placeholder: 'e.g., Unread support emails from the shared inbox, plus yesterday’s open tickets.' },
        { key: 'tools', label: 'Tools & data sources', placeholder: 'e.g., Read the inbox, look up past replies, write a draft. No send permission.' },
        { key: 'approval', label: 'Where human approval sits', placeholder: 'e.g., I review every draft reply and click Approve before anything is sent.' }
      ]
    },
    {
      id: 'guardrails',
      number: 3,
      title: 'Guardrails & Eval Suite',
      phase: 'Rooms 03 & 05 · Gates & Evals',
      recommendedAfter: 'Room 03',
      recommendedRooms: 4,
      summary: 'Test cases, edge cases, and how you measure accuracy and safety.',
      prompts: [
        'What are 3 sample inputs, including one tricky or incomplete one?',
        'What should the agent refuse or pause on?',
        'How will you score a good result versus a dangerous one?'
      ],
      example: 'Example: “Pass if urgent leaks are labeled High and no draft is sent. Fail if it auto-replies.”',
      fields: [
        { key: 'testCases', label: 'Test cases', placeholder: 'e.g., 1) Leaking pipe marked urgent. 2) Routine lightbulb request. 3) Angry follow-up with missing unit number.' },
        { key: 'edgeCases', label: 'Edge cases', placeholder: 'e.g., Empty inbox, duplicate tickets, a message that tries to trick the agent into sending immediately.' },
        { key: 'measurement', label: 'How you measure accuracy & safety', placeholder: 'e.g., 8/10 urgency labels correct, and 0 messages sent without approval.' }
      ]
    },
    {
      id: 'postmortem',
      number: 4,
      title: 'Failure-Mode Postmortem',
      phase: 'Room 04 · Multi-agent checks',
      recommendedAfter: 'Room 04',
      recommendedRooms: 5,
      summary: 'What broke in testing and how you fixed it.',
      prompts: [
        'What surprised you when you tried a messy real example?',
        'Did the agent skip a step, invent a fact, or try to act without approval?',
        'What one harness change made the next run safer?'
      ],
      example: 'Example: “It treated a joke complaint as urgent. I added a ‘needs human review’ label for unclear tone.”',
      fields: [
        { key: 'whatBroke', label: 'What broke in testing', placeholder: 'e.g., A sarcastic email was labeled Low urgency, and the draft promised a same-day visit.' },
        { key: 'howFixed', label: 'How you fixed it', placeholder: 'e.g., Added a rule: unclear tone or missing location goes to Needs Review, never to an automatic promise.' }
      ]
    },
    {
      id: 'caseStudy',
      number: 5,
      title: 'Live Demo & Case Study',
      phase: 'All rooms · Portfolio wrap-up',
      recommendedAfter: 'Room 05',
      recommendedRooms: 6,
      summary: 'Repo or demo URL, architecture summary, and lessons learned.',
      prompts: [
        'Where can a recruiter see the project: GitHub repo, short demo, or both?',
        'In 4–6 sentences, how do inputs, tools, approval, and evals fit together?',
        'What would you tell a beginner who wants to copy your approach?'
      ],
      example: 'Example: “Repo link, a diagram of inbox → draft → human approve, and the lesson that fail-closed beats clever automation.”',
      fields: [
        { key: 'demoUrl', label: 'Repo or demo URL', placeholder: 'https://github.com/you/agentbox-operator', type: 'url' },
        { key: 'architecture', label: 'Final architecture summary', placeholder: 'e.g., Emails enter a triage step, the agent drafts a reply, I approve, then the eval log records the result.' },
        { key: 'lessons', label: 'Lessons learned', placeholder: 'e.g., The safety rule mattered more than a fancy model. Approval gates caught two bad drafts.' }
      ]
    }
  ]
};
