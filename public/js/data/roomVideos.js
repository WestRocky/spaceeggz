/* ==========================================================================
   AGENTBOX // Recommended lectures & talks mapped to Playbook rooms 00–05
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.ROOM_VIDEOS = {
  room00: {
    label: 'Room 00 // Foundation & Operator Mindset',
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
    label: 'Room 01 // Operation Inbox Shield (Harness & Defense)',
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
        title: 'Securing AI Agents: Prevent Hidden Prompt Injection',
        speaker: 'IBM Technology',
        duration: '~10 min',
        url: 'https://www.youtube.com/watch?v=5ZA1lTxTH3c',
        note: 'How indirect/buried prompt injections hijack tool-using agents.'
      }
    ]
  },

  room02: {
    label: 'Room 02 // Operation Clean Skill (Modular Skills)',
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
    label: 'Room 03 // Operation Zero Trust Flow (HITL Gates)',
    videos: [
      {
        title: 'Human in the Loop (HITL) using LangGraph',
        speaker: 'CampusX',
        duration: '~40 min',
        url: 'https://www.youtube.com/watch?v=xxqZzVZ4gE0',
        note: 'Interrupts, pause-and-resume execution, and checkpoints for high-stakes actions.'
      }
    ]
  },

  room04: {
    label: 'Room 04 // Operation Triad (Multi-Agent & LangGraph)',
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
    label: 'Room 05 // Operation Scorecard (Security & Evals)',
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
    label: 'Room 06 // Production Ops (Observability & CI/CD Evals)',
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
    label: 'Room 07 // RAG & Retrieval Evaluation',
    videos: [
      {
        title: 'Attacking AI',
        speaker: 'Jason Haddix (NDC Security 2026)',
        duration: '~56 min',
        url: 'https://www.youtube.com/watch?v=j51uMah-3js',
        note: 'Indirect injection and poisoned context that also show up in retrieved documents.'
      },
      {
        title: 'Evals for High-Stakes AI Agents',
        speaker: 'Doneyli De Jesus & Annabell Schäfer (Langfuse / AI Engineer)',
        duration: '~54 min',
        url: 'https://www.youtube.com/watch?v=obfPzbapMIM',
        note: 'Eval datasets and CI gates that retrieval metrics can plug into.'
      }
    ]
  },

  room08: {
    label: 'Room 08 // Tool-Use Sandboxing & Blast-Radius Containment',
    videos: [
      {
        title: 'Securing AI Agents: Prevent Hidden Prompt Injection',
        speaker: 'IBM Technology',
        duration: '~10 min',
        url: 'https://www.youtube.com/watch?v=5ZA1lTxTH3c',
        note: 'Why tool-using agents need isolation once an injection lands.'
      },
      {
        title: 'Harness Engineering: Humans Steer, Agents Execute',
        speaker: 'Ryan Lopopolo (OpenAI)',
        duration: '~46 min',
        url: 'https://www.youtube.com/watch?v=am_oeAoUhew',
        note: 'Deterministic scaffolding around tool execution and human control.'
      }
    ]
  },

  room09: {
    label: 'Room 09 // Concurrency, Rate Limits & Failure Recovery',
    videos: [
      {
        title: 'Build Agents That Run for Hours (Workshop)',
        speaker: 'Anthropic (AI Engineer)',
        duration: '~1 hr 15 min',
        url: 'https://www.youtube.com/watch?v=mR-WAvEPRwE',
        note: 'Long-running agent loops, retries, and why unbounded recovery fails in production.'
      },
      {
        title: 'How We Build Effective Agents',
        speaker: 'Barry Zhang (Anthropic)',
        duration: '~15 min',
        url: 'https://www.youtube.com/watch?v=D7_ipDqhtwk',
        note: 'Keep agent loops simple, observable, and bounded under load.'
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
          <p class="room-videos-label">${escapeHtml(section.label)}</p>
        </div>
        <span class="tag tag-cyan room-videos-count">${countLabel}</span>
      </div>
      <div class="room-videos-grid">
        ${cards}
      </div>
    </section>
  `;
};
