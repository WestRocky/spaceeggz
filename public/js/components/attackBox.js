/* ==========================================================================
   AGENTBOX // QuickNav Command Palette
   QUICKNAV // Client-side navigation palette — not a live container shell
   ========================================================================== */

window.AgentBox = window.AgentBox || {};

window.AgentBox.AttackBox = (function () {
  const outputEl = () => document.getElementById('attackbox-output');
  const drawerEl = () => document.getElementById('attackbox-drawer');
  const inputEl = () => document.getElementById('attackbox-input');
  const toggleBtn = () => document.getElementById('toggle-attackbox');

  const ROUTES = {
    'command-hq': '/command-hq',
    'learning-path': '/learning-path',
    'start-here': '/start-here',
    'foundations': '/foundations',
    'field-manual': '/field-manual',
    'capstone': '/capstone',
    'reference': '/operator/reference'
  };

  let history = [];
  let historyIdx = -1;
  let booted = false;
  let executingCommand = false;
  let resetDuringCommand = false;
  let navigationFeedback = null;

  function currentPath() {
    const hash = String((window.location && window.location.hash) || '');
    if (hash.startsWith('#/')) return hash.slice(1).split('?')[0] || '/';
    return (window.location && window.location.pathname) || '/';
  }

  function go(path) {
    if (window.AgentBox.App && typeof window.AgentBox.App.navigateTo === 'function') {
      window.AgentBox.App.navigateTo(path);
      return;
    }
    const hist = window.history;
    if (hist && typeof hist.pushState === 'function') hist.pushState(null, '', path);
    else if (hist && typeof hist.replaceState === 'function') hist.replaceState(null, '', path);
    if (window.location) {
      window.location.pathname = path;
      window.location.hash = '';
    }
  }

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
    println('║         SpaceEggz QuickNav v1.0            ║', 'log-info attackbox-banner');
    println('╚════════════════════════════════════════════╝', 'log-info attackbox-banner');
    println('Fast keyboard command palette for jumping across rooms, Example portfolio, and audit views (not a live container shell).', 'log-dim');
    println('Type `help` for commands. Press ` (backtick) or Esc to toggle.', 'log-dim');
  }

  function clearOutput(out, keep = []) {
    if (typeof out.replaceChildren === 'function') {
      out.replaceChildren(...keep);
    } else {
      out.innerHTML = '';
      out.children = [];
      keep.forEach((line) => out.appendChild(line));
    }
    out.scrollTop = 0;
  }

  function resetForRouteChange() {
    const out = outputEl();
    const keep = !executingCommand && navigationFeedback && navigationFeedback.path === currentPath()
      ? navigationFeedback.lines : [];
    navigationFeedback = null;
    if (executingCommand) resetDuringCommand = true;
    if (out) clearOutput(out, keep);
    const inp = inputEl();
    if (inp) inp.value = '';
    historyIdx = -1;
  }

  function runCommand(raw) {
    const out = outputEl();
    const beforePath = currentPath();
    const before = out ? Array.from(out.children || []) : [];
    navigationFeedback = null;
    executingCommand = true;
    resetDuringCommand = false;
    try {
      return executeCommand(raw);
    } finally {
      executingCommand = false;
      if (out && !resetDuringCommand && currentPath() !== beforePath) {
        // Route shortcuts print before the asynchronous popstate event.
        navigationFeedback = {
          path: currentPath(),
          lines: Array.from(out.children || []).filter((line) => !before.includes(line))
        };
      }
    }
  }

  function executeCommand(raw) {
    const cmdLine = raw.trim();
    if (!cmdLine) return;
    history.unshift(cmdLine);
    historyIdx = -1;
    println(`quicknav › ${cmdLine}`, 'log-ok');

    const parts = cmdLine.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');
    const DATA = window.AgentBox.DATA;

    switch (cmd) {
      case 'help':
        println('Available commands:', 'log-info');
        println('  help            Show this command list');
        println('  rooms           List all rooms and jump with `open beginner-01` or `open room-01`');
        println('  open <room-id>  Navigate directly to a room (e.g., open beginner-01)');
        println('  Route shortcuts: ' + Object.keys(ROUTES).join(', '));
        println('  clear           Clear output');
        break;

      case 'rooms': {
        const registryRooms = (window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.rooms) || DATA.rooms;
        registryRooms.forEach(r => {
          const content = (DATA.rooms || []).find((item) => item.id === r.id) || r;
          const pacing = String(content.pacing || r.track || content.drill || '').trim();
          const pacingLabel = pacing ? `Pacing: ${pacing}` : 'Pacing: Self-paced';
          const projected = typeof window.AgentBox.roomProject === 'function'
            ? window.AgentBox.roomProject(r.id, 'quicknav')
            : null;
          const title = (projected && projected.title) || r.title;
          const track = (projected && projected.track) || r.track || '';
          println(`  ${r.id}  (${content.difficulty || r.difficulty || ''})  ${pacingLabel}  [${track}] — ${title}`);
        });
        println('Tip: run `open beginner-01` for the Beginner track, or `open room-00` for Intermediate.', 'log-dim');
        break;
      }

      case 'open': {
        const normalized = arg.toLowerCase();
        const registryRooms = (window.AgentBox.ROOM_REGISTRY && window.AgentBox.ROOM_REGISTRY.rooms) || [];
        const room = DATA.rooms.find(r => r.id === normalized || String(r.code || '').toLowerCase() === normalized)
          || registryRooms.find(r => r.id === normalized || String(r.code || '').toLowerCase() === normalized);
        if (!room) {
          println(`Error: unknown room "${arg}". Run \`rooms\` to see valid IDs.`, 'log-err');
        } else {
          window.AgentBox.App.openRoom(room.id);
          const Store = window.AgentBox.Store;
          const gate = Store && typeof Store.getRoomGateState === 'function' ? Store.getRoomGateState(room.id) : null;
          if (gate && gate.status === 'LOCKED') {
            const prerequisite = DATA.rooms.find(r => r.id === gate.blockedByRoomId);
            const required = gate.blockedByRoomId
              ? ' Requires ' + (prerequisite ? (prerequisite.code || prerequisite.id) : gate.blockedByRoomId) + ' (' + gate.completed + '/' + gate.total + ' completed).'
              : '';
            const destination = currentPath() === '/learning-path'
              ? ' Redirected to /learning-path.'
              : '';
            println('Locked: ' + room.code + '.' + required + destination, 'log-err');
          } else {
            const projected = typeof window.AgentBox.roomProject === 'function'
              ? window.AgentBox.roomProject(room.id, 'quicknav')
              : null;
            println(`Navigated to ${room.code}: ${(projected && projected.title) || room.title}`, 'log-ok');
          }
        }
        break;
      }

      case 'clear':
        if (outputEl()) outputEl().innerHTML = '';
        break;

      default:
        if (Object.prototype.hasOwnProperty.call(ROUTES, cmd) && !arg) {
          go(ROUTES[cmd]);
          println(`Navigated to ${ROUTES[cmd]}`, 'log-ok');
        } else {
          println(`Command not found: ${cmd}. Type \`help\` to list commands.`, 'log-err');
        }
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

    window.addEventListener('popstate', () => close());
    window.addEventListener('resize', () => {
      if (isNarrowViewport() && isOpen()) close();
    });
    syncAria(false);
  }

  return { init, toggle, close, runCommand, resetForRouteChange };
})();
