/* ==========================================================================
   AGENTBOX // QuickNav Command Palette
   Client-side navigation palette — not a live container shell
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.AttackBox = (function () {
  const outputEl = () => document.getElementById('attackbox-output');
  const drawerEl = () => document.getElementById('attackbox-drawer');
  const inputEl = () => document.getElementById('attackbox-input');
  const toggleBtn = () => document.getElementById('toggle-attackbox');

  const VIRTUAL_FS = {
    'README.md': 'AGENTBOX PLAYBOOK SANDBOX\nStart Today: Drill 1 — harden Weekday Inbox Scan in Grok Bot.\nTip: Try `ls -a` to inspect hidden operator files.',
    'playbook.spec.yaml': 'target_date: 2027-06-30\nroutines_weekly: 3\nfail_closed: true\napprover: Operator\nseven_day_dead_rule: enabled',
    'n8n-warning.txt': 'WARNING: n8n Agent Guardrails/Approvals are in Preview.\nA tool call continues if its review request cannot reach a reviewer!\nAlways isolate consequential actions in a separate post-agent workflow step.',
    '.1pct_secret': 'ACCESS GRANTED // QUICKNAV OPERATOR VERIFIED\nBonus Flag Discovered: DRILL-CHECKPOINT{CLI_HYGIENE_LOCAL_FIRST}\nBadge unlocked automatically!'
  };

  let history = [];
  let historyIdx = -1;
  let booted = false;

  function println(text, cls = '') {
    const out = outputEl();
    if (!out) return;
    const div = document.createElement('div');
    div.className = 'log-line ' + cls;
    div.textContent = text;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  }

  function boot() {
    if (booted) return;
    booted = true;
    println('╔════════════════════════════════════════════╗', 'log-info attackbox-banner');
    println('║         AGENTBOX QUICKNAV v1.0             ║', 'log-info attackbox-banner');
    println('╚════════════════════════════════════════════╝', 'log-info attackbox-banner');
    println('QuickNav Command Palette for fast keyboard jumps across rooms and playbook utilities — not a live container shell.', 'log-dim');
    println('Type `help` for available commands. Press ` (backtick) to toggle terminal.', 'log-dim');
  }

  function runCommand(raw) {
    const cmdLine = raw.trim();
    if (!cmdLine) return;
    history.unshift(cmdLine);
    historyIdx = -1;
    println(`operator@agentbox:~$ ${cmdLine}`, 'log-ok');

    const parts = cmdLine.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');
    const Store = window.AgentBox.Store;
    const DATA = window.AgentBox.DATA;

    switch (cmd) {
      case 'help':
        println('Available commands:', 'log-info');
        println('  help            Show this command list');
        println('  whoami          Display operator rank, XP, and 1% mission status');
        println(`  status          Show completion progress across all ${DATA.rooms.length} rooms`);
        println('  rooms           List all rooms and jump with `open room-01`');
        println('  open <room-id>  Navigate directly to a room (e.g., open room-01)');
        println('  ls [-a]         List files in ~/agentbox-playbook');
        println('  cat <file>      Inspect a local playbook file');
        println('  scan-inbox      Simulate Drill 1 quick threat check');
        println('  check-n8n       Print Drill 2 fail-closed gate checklist');
        println('  audit-lab       Show 4-node Home Lab hardware inventory');
        println('  export-cos      Print Chief of Staff Markdown status report');
        println('  clear           Clear terminal output');
        break;

      case 'whoami': {
        const rank = Store.getRankInfo();
        const st = Store.getState();
        const signedIn = window.AgentBox.Auth && window.AgentBox.Auth.getUser && window.AgentBox.Auth.getUser();
        println(`Operator: ${signedIn ? signedIn.displayName : 'Lab Operator'}`, 'log-ok');
        println(`Rank:     ${rank.current.badge} ${rank.current.name} (${st.xp} XP)`);
        println(`Streak:   ${st.streakDays} day(s)`);
        println(`Mission:  Ship fail-closed, CI-verified AI agent systems`);
        break;
      }

      case 'status': {
        const ov = Store.getOverallProgress();
        println(`Overall Progress: ${ov.pct}% (${ov.solvedQ}/${ov.totalQ} targets · ${ov.completedRooms}/${ov.totalRooms} rooms)`, 'log-info');
        DATA.rooms.forEach(r => {
          const p = Store.getRoomProgress(r);
          const bar = '█'.repeat(Math.round(p.pct / 10)) + '░'.repeat(10 - Math.round(p.pct / 10));
          println(`  ${r.id}  [${bar}] ${String(p.pct).padStart(3)}%  ${r.title}`, p.complete ? 'log-ok' : '');
        });
        break;
      }

      case 'rooms':
        DATA.rooms.forEach(r => {
          const pacing = String(r.pacing || r.track || r.drill || '').trim();
          const pacingLabel = pacing ? `Pacing: ${pacing}` : 'Pacing: Self-paced';
          println(`  ${r.id}  (${r.difficulty})  ${pacingLabel} — ${r.title}`);
        });
        println('Tip: run `open room-01` to jump directly into Drill 1.', 'log-dim');
        break;

      case 'open': {
        const room = DATA.rooms.find(r => r.id === arg);
        if (!room) {
          println(`Error: unknown room "${arg}". Run \`rooms\` to see valid IDs.`, 'log-err');
        } else {
          window.AgentBox.App.openRoom(room.id);
          println(`Navigated to ${room.code}: ${room.title}`, 'log-ok');
        }
        break;
      }

      case 'ls': {
        const showHidden = arg.includes('-a');
        const files = Object.keys(VIRTUAL_FS).filter(f => showHidden || !f.startsWith('.'));
        println(files.join('    '), 'log-info');
        break;
      }

      case 'cat': {
        if (!arg || !VIRTUAL_FS[arg]) {
          println(`cat: ${arg || '(missing file)'}: No such file`, 'log-err');
        } else {
          println(VIRTUAL_FS[arg], arg === '.1pct_secret' ? 'log-ok' : '');
          if (arg === '.1pct_secret') {
            Store.awardBadge('terminal-hacker');
            window.AgentBox.App.refreshHud();
          }
        }
        break;
      }

      case 'scan-inbox':
        println('[DRILL 1 CHECK] Target: Grok Bot Weekday Inbox Scan', 'log-info');
        println('  1. Work Gmail:     CONNECTED', 'log-ok');
        println('  2. Personal Gmail: DISCONNECTED -> MUST emit BLOCKED (no silent-skip!)', 'log-warn');
        println('  3. Payload Check:  Buried invoice injection detected -> Treat Data != Commands', 'log-warn');
        break;

      case 'check-n8n':
        println('[DRILL 2 FAIL-CLOSED CHECKLIST]', 'log-info');
        println('  [x] Agent holds NO consequential tools');
        println('  [x] Consequential action sits in separate step AFTER agent');
        println('  [x] Deterministic Code node checks schema + hard budget');
        println('  [x] Executes ONLY on explicit "approved" from Operator');
        println('  [x] Timeouts, disconnects, errors & malformed replies -> BLOCKED');
        break;

      case 'audit-lab':
        println('[HOME LAB HARDWARE FLEET]', 'log-info');
        println('  - Local GPU Node: Ollama + Open WebUI (wipe n8n/creds before OSINT!)');
        println('  - Primary Workstation:  n8n, smaller local models, CLI, containers');
        println('  - Secondary Linux Node:                 CLI workflows, container prototyping');
        println('  - Network rule:                    Bind to localhost / private LAN / mesh only');
        break;

      case 'export-cos':
        println(Store.generateChiefOfStaffMarkdown(), 'log-info');
        break;

      case 'clear':
        if (outputEl()) outputEl().innerHTML = '';
        break;

      default:
        println(`Command not found: ${cmd}. Type \`help\` to list commands.`, 'log-err');
    }
  }

  function backdropEl() {
    return document.getElementById('attackbox-backdrop');
  }

  function isOpen() {
    const drawer = drawerEl();
    return !!(drawer && !drawer.classList.contains('hidden'));
  }

  function isNarrowViewport() {
    return window.matchMedia('(max-width: 960px)').matches;
  }

  function syncAria(openNow) {
    const drawer = drawerEl();
    const btn = toggleBtn();
    const backdrop = backdropEl();
    drawer?.setAttribute('aria-hidden', openNow ? 'false' : 'true');
    btn?.setAttribute('aria-expanded', openNow ? 'true' : 'false');
    if (backdrop) {
      backdrop.classList.toggle('hidden', !openNow);
      backdrop.hidden = !openNow;
    }
  }

  function close(options = {}) {
    if (!isOpen() && !options.force) {
      syncAria(false);
      return;
    }
    toggle(false, options);
  }

  function toggle(force, options = {}) {
    const drawer = drawerEl();
    const btn = toggleBtn();
    if (!drawer) return;
    const shouldOpen = typeof force === 'boolean' ? force : drawer.classList.contains('hidden');
    drawer.classList.toggle('hidden', !shouldOpen);
    btn && btn.classList.toggle('open', shouldOpen);
    syncAria(shouldOpen);
    if (shouldOpen) {
      boot();
      setTimeout(() => inputEl() && inputEl().focus(), 40);
    } else if (options.restoreFocus) {
      btn && btn.focus();
    }
  }

  function init() {
    document.getElementById('toggle-attackbox')?.addEventListener('click', () => toggle());
    document.getElementById('attackbox-close-btn')?.addEventListener('click', () => toggle(false));
    document.getElementById('attackbox-clear-btn')?.addEventListener('click', () => runCommand('clear'));
    document.getElementById('attackbox-help-btn')?.addEventListener('click', () => runCommand('help'));
    backdropEl()?.addEventListener('click', () => close());
    document.querySelectorAll('[data-quicknav-route]').forEach((link) => {
      link.addEventListener('click', () => close());
    });

    document.getElementById('attackbox-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const inp = inputEl();
      if (!inp) return;
      const val = inp.value;
      inp.value = '';
      runCommand(val);
    });

    inputEl()?.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (historyIdx + 1 < history.length) {
          historyIdx++;
          e.target.value = history[historyIdx];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIdx > 0) {
          historyIdx--;
          e.target.value = history[historyIdx];
        } else {
          historyIdx = -1;
          e.target.value = '';
        }
      }
    });

    // Global backtick shortcut when not typing in an input
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        close({ restoreFocus: true });
        return;
      }
      if (e.key === '`' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        toggle();
      }
    });

    window.addEventListener('hashchange', () => close());
    window.addEventListener('resize', () => {
      if (isNarrowViewport() && isOpen()) close();
    });
    syncAria(false);
  }

  return { init, toggle, close, runCommand };
})();
