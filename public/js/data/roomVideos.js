/* ==========================================================================
   AGENTBOX // Recommended lectures & talks mapped to Playbook rooms 00–09
   Each room uses unique, topic-specific talks. No recycled foundational videos.
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.ROOM_VIDEOS = {
  room00: {
    label: 'Room 00 // Fail-Closed Triage & Verifier Contract',
    videos: [
      {
        title: 'From Vibe Coding to Agentic Engineering',
        speaker: 'Andrej Karpathy (Sequoia Capital)',
        duration: '~30 min',
        url: 'https://www.youtube.com/watch?v=96jN2OCOfLs',
        note: 'Why agentic engineering requires verifiability, taste, and sharp judgment.'
      },
      {
        title: 'Software Is Changing (Again)',
        speaker: 'Andrej Karpathy (Y Combinator)',
        duration: '~40 min',
        url: 'https://www.youtube.com/watch?v=LCEmiRjPEtQ',
        note: 'Software 3.0, autonomy sliders, and the Iron Man augmentation model.'
      }
    ]
  },

  room01: {
    label: "Room 01 // Indirect Multi-Turn Injection & Taint-Tracked Verifiers",
    videos: [
      {
        title: 'How We Build Effective Agents',
        speaker: 'Barry Zhang (Anthropic)',
        duration: '~15 min',
        url: 'https://www.youtube.com/watch?v=D7_ipDqhtwk',
        note: 'Keep agent loops simple, composable, and grounded in observable behavior.'
      },
      {
        title: 'Harness Engineering: Humans Steer, Agents Execute',
        speaker: 'Ryan Lopopolo (OpenAI)',
        duration: '~46 min',
        url: 'https://www.youtube.com/watch?v=am_oeAoUhew',
        note: 'Building deterministic scaffolding so agents execute reliably under human control.'
      },
      {
        title: 'Defending LLM - Prompt Injection',
        speaker: 'LiveOverflow',
        duration: '~17 min',
        url: 'https://www.youtube.com/watch?v=VbNPZ1n6_vY',
        note: 'Treat model output as untrusted input and constrain what a successful injection can do.'
      }
    ]
  },

  room02: {
    label: "Room 02 // MCP Manifest Pinning & Secret Hygiene",
    videos: [
      {
        title: "Don't Build Agents, Build Skills Instead",
        speaker: 'Barry Zhang & Mahesh Murag (Anthropic)',
        duration: '~16 min',
        url: 'https://www.youtube.com/watch?v=CEvIs9y1uog',
        note: 'Packaging procedural knowledge into portable, reusable skills.'
      },
      {
        title: 'Build a Coding Agent Harness From an Empty Loop',
        speaker: 'Tejas Kumar (IBM)',
        duration: '~61 min',
        url: 'https://www.youtube.com/watch?v=hUCn9ZnXujQ',
        note: 'Hands-on build: tool registries, usage budgets, permissions, and compaction.'
      }
    ]
  },

  room03: {
    label: 'Room 03 // Durable Cryptographic HITL Approval Gates',
    videos: [
      {
        title: 'Human in the Loop (HITL) using LangGraph',
        speaker: 'CampusX',
        duration: '~40 min',
        url: 'https://www.youtube.com/watch?v=xxqZzVZ4gE0',
        note: 'Interrupts, pause-and-resume execution, and checkpoints for high-stakes actions.'
      },
      {
        title: 'Human-in-the-Loop Automation with n8n',
        speaker: 'Liam McGarrigle (AI Engineer)',
        duration: '~45 min',
        url: 'https://www.youtube.com/watch?v=tDArkCqjA-c',
        note: 'Gate destructive n8n tools behind an explicit human review step.'
      }
    ]
  },

  room04: {
    label: "Room 04 // Multi-Agent Taint Provenance & Swarm Routing",
    videos: [
      {
        title: 'Agentic AI With LangGraph & MCP Crash Course',
        speaker: 'Krish Naik',
        duration: '~2 hr 27 min',
        url: 'https://www.youtube.com/watch?v=dIb-DujRNEo',
        note: 'Deep reference covering state, memory, streaming, HITL, and MCP servers.'
      }
    ]
  },

  room05: {
    label: 'Room 05 // Metered Model Routing & Cost Governance',
    videos: [
      {
        title: 'Attacking AI',
        speaker: 'Jason Haddix (NDC Security 2026)',
        duration: '~56 min',
        url: 'https://www.youtube.com/watch?v=j51uMah-3js',
        note: 'Real-world red-team methodology and prompt-injection taxonomy.'
      },
      {
        title: 'Build Agents That Run for Hours (Workshop)',
        speaker: 'Anthropic (AI Engineer)',
        duration: '~1 hr 15 min',
        url: 'https://www.youtube.com/watch?v=mR-WAvEPRwE',
        note: 'Why self-evaluation is a trap, adversarial evaluators, and trace debugging.'
      }
    ]
  },

  room06: {
    label: 'Room 06 // Observability & CI/CD Eval Gates',
    videos: [
      {
        title: 'OpenTelemetry GenAI in Practice: What the Spec Says Vs. What You Actually See',
        speaker: 'Zach Groves (Datadog / CNCF)',
        duration: '~24 min',
        url: 'https://www.youtube.com/watch?v=289rsaYNLOA',
        note: 'GenAI semantic conventions, span attributes, and how to validate LLM traces in production.'
      },
      {
        title: 'Langfuse Walkthrough - Full Demo of Agent Tracing, Evals, Experiments and Prompt Management',
        speaker: 'Langfuse',
        duration: '~15 min',
        url: 'https://www.youtube.com/watch?v=THfB4p2xCFY',
        note: 'OpenTelemetry-native agent tracing, eval datasets, and CI/CD experiment gates in Langfuse.'
      },
      {
        title: 'Evals for High-Stakes AI Agents',
        speaker: 'Doneyli De Jesus & Annabell Schäfer (Langfuse / AI Engineer)',
        duration: '~54 min',
        url: 'https://www.youtube.com/watch?v=obfPzbapMIM',
        note: 'Build eval datasets, run CI on every prompt change, and block merges when scores drop.'
      }
    ]
  },

  room07: {
    label: "Room 07 // Multi-Tenant RAG AuthZ & Poisoned-Chunk Eval",
    videos: [
      {
        title: 'Building Production-Ready RAG Applications',
        speaker: 'Jerry Liu (LlamaIndex / AI Engineer)',
        duration: '~35 min',
        url: 'https://www.youtube.com/watch?v=TRjq7t2Ms5I',
        note: 'Measure retrieval with hit rate, MRR, and NDCG before judging the generated paragraph.'
      },
      {
        title: 'Navigating RAG Optimization with an Evaluation Driven Compass',
        speaker: 'Atita Arora & Deanna Emery (AI Engineer)',
        duration: '~30 min',
        url: 'https://www.youtube.com/watch?v=DId2KP8Ykz4',
        note: 'Use an evaluation loop to find whether retrieval, chunking, or synthesis is the failing stage.'
      }
    ]
  },

  room08: {
    label: "Room 08 // NHI Delegation, Permission Intersection & Sandboxing",
    videos: [
      {
        title: 'Safely Giving AI Agents Access to Your Company with Docker Sandboxes',
        speaker: 'Mark Lechner (CISO, Docker)',
        duration: '~25 min',
        url: 'https://www.youtube.com/watch?v=yprhNWNkAnU',
        note: 'Give tool-using agents a microVM boundary and enforce network policy outside the workload.'
      },
      {
        title: 'Zero Secrets: Building Secure Infrastructure for AI Agents',
        speaker: 'Jonathan Ström (Jfokus)',
        duration: '~30 min',
        url: 'https://www.youtube.com/watch?v=ci67MiS9oE8',
        note: 'Keep credentials off the agent host and mediate tool access through a control plane.'
      }
    ]
  },

  room09: {
    label: 'Room 09 // Concurrency, Rate Limits & Failure Recovery',
    videos: [
      {
        title: 'Better Call Fallback: Designing resilient services',
        speaker: 'Tomasz Nurkiewicz (Infoshare 2023)',
        duration: '~38 min',
        url: 'https://www.youtube.com/watch?v=qAnNqEvcRso',
        note: 'Retries, circuit breakers, idempotence, and thundering-herd jitter under load.'
      },
      {
        title: 'Self-Healing Systems: The Road to 99.99% Uptime',
        speaker: 'William Ting (PyBay 2016)',
        duration: '~39 min',
        url: 'https://www.youtube.com/watch?v=_nybfUxPhco',
        note: 'Circuit breakers, queues, and idempotent operations for failure recovery.'
      }
    ]
  }
};

window.AgentBox.roomVideoKey = function roomVideoKey(roomId) {
  const raw = String(roomId || '');
  if (window.AgentBox.ROOM_VIDEOS[raw]) return raw;
  const compact = raw.replace(/-/g, '');
  if (window.AgentBox.ROOM_VIDEOS[compact]) return compact;
  return '';
};

window.AgentBox.renderRoomVideosSection = function renderRoomVideosSection(roomId) {
  const key = window.AgentBox.roomVideoKey(roomId);
  const section = key ? window.AgentBox.ROOM_VIDEOS[key] : null;
  if (!section || !section.videos || !section.videos.length) return '';
  const projected = typeof window.AgentBox.roomProject === 'function'
    ? window.AgentBox.roomProject(roomId, 'learning-path')
    : null;
  const videoLabel = (projected && projected.title)
    ? `Room ${(typeof window.AgentBox.roomIdFromAny === 'function' ? window.AgentBox.roomIdFromAny(roomId) : String(roomId || '')).replace(/\D/g, '').padStart(2, '0')} // ${projected.title}`
    : section.label;

  const escapeHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const youtubeWatch = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]+$/;
  const count = section.videos.length;
  const countLabel = `${count} ${count === 1 ? 'TALK' : 'TALKS'}`;

  const cards = section.videos.map((video) => {
    const href = youtubeWatch.test(video.url) ? video.url : '#';
    return `
      <a
        class="room-video-card"
        href="${escapeHtml(href)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        <div class="room-video-card-top">
          <h4 class="room-video-title">${escapeHtml(video.title)}</h4>
          <span class="room-video-duration">${escapeHtml(video.duration)}</span>
        </div>
        <p class="room-video-speaker">${escapeHtml(video.speaker)}</p>
        <p class="room-video-note">${escapeHtml(video.note)}</p>
      </a>
    `;
  }).join('');

  return `
    <section class="room-videos" data-room-videos="${escapeHtml(key)}" aria-labelledby="room-videos-heading">
      <div class="room-videos-header">
        <div>
          <div class="eyebrow">SUPPLEMENTAL LECTURES</div>
          <h3 id="room-videos-heading">Recommended Lectures &amp; Talks</h3>
          <p class="room-videos-label">${escapeHtml(videoLabel)}</p>
        </div>
        <span class="tag tag-cyan room-videos-count">${countLabel}</span>
      </div>
      <div class="room-videos-grid">
        ${cards}
      </div>
    </section>
  `;
};
