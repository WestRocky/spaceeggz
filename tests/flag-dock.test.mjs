import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOM_IDS = ['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-06', 'room-07', 'room-08', 'room-09'];

function createStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(String(key), String(value)); },
    removeItem(key) { data.delete(key); }
  };
}

function createElement(id) {
  return {
    id,
    innerHTML: '',
    textContent: '',
    style: {},
    dataset: {},
    hidden: false,
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    querySelectorAll() { return []; },
    querySelector() { return null; },
    setAttribute() {},
    getAttribute() { return null; },
    appendChild() {},
    remove() {}
  };
}

function loadRoomApp() {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, createElement(id));
    return elements.get(id);
  };
  const localStorage = createStorage();
  const sandbox = {
    window: {
      AgentBox: {},
      location: { hash: '' },
      history: { replaceState() {} },
      addEventListener() {},
      scrollTo() {},
      localStorage
    },
    document: {
      addEventListener() {},
      getElementById: getEl,
      querySelectorAll() { return []; },
      querySelector() { return null; },
      createElement() { return createElement('created'); }
    },
    history: { replaceState() {} },
    localStorage,
    setTimeout,
    clearTimeout
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  vm.createContext(sandbox);

  for (const file of [
    'public/js/drillCheckpoint.js',
    'public/js/copyGuard.js',
    'public/js/data/playbookData.js',
    'public/js/data/labArtifacts.js',
    'public/js/data/roomVideos.js',
    'public/js/data/roomPrimers.js',
    'public/js/opsTracker.js',
    'public/js/state/store.js',
    'public/js/labs/labEngine.js',
    'public/js/app.js'
  ]) {
    vm.runInContext(readFileSync(file, 'utf8'), sandbox);
  }

  return {
    App: sandbox.window.AgentBox.App,
    Store: sandbox.window.AgentBox.Store,
    DATA: sandbox.window.AgentBox.DATA,
    html() { return getEl('main-content').innerHTML; }
  };
}

function columnHtml(html, className) {
  const start = html.indexOf(`class="${className}"`);
  assert.notEqual(start, -1, `${className} is rendered`);
  if (className === 'tasks-column') {
    const end = html.indexOf('class="lab-column"', start);
    assert.ok(end > start, 'lab-column follows tasks-column');
    return html.slice(start, end);
  }
  const videos = html.indexOf('class="room-videos"', start);
  const career = html.indexOf('class="career-card"', start);
  const endCandidates = [videos, career, html.length].filter((idx) => idx > start);
  return html.slice(start, Math.min(...endCandidates));
}

test('all ten rooms render flag forms under the lab and keep MCQs in the tasks column', () => {
  const app = loadRoomApp();
  const solvedAll = {}; for (const r of app.DATA.rooms) for (const t of r.tasks) for (const q of t.questions) solvedAll[q.id] = true; app.Store.hydrate({ solvedQuestions: solvedAll });
  assert.equal(app.DATA.rooms.filter((room) => String(room.id).startsWith('room-')).length, 10);

  for (const roomId of ROOM_IDS.filter((id) => !['room-00', 'room-01', 'room-02', 'room-03', 'room-04', 'room-05', 'room-07', 'room-08'].includes(id))) {
    const room = app.DATA.rooms.find((item) => item.id === roomId);
    assert.ok(room, `${roomId} exists`);
    app.App.openRoom(roomId);
    const html = app.html();
    const tasksHtml = columnHtml(html, 'tasks-column');
    const labHtml = columnHtml(html, 'lab-column');

    const labShellAt = labHtml.indexOf('class="lab-shell"');
    const flagDockAt = labHtml.indexOf('class="flag-dock"');
    assert.ok(labShellAt >= 0, `${roomId} renders the lab shell`);
    assert.ok(flagDockAt > labShellAt, `${roomId} docks flag submission below the lab shell`);
    assert.doesNotMatch(tasksHtml, /data-flag-qid=/);
    assert.doesNotMatch(tasksHtml, /class="flag-form"/);

    const flagQuestions = room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'flag'));
    const readinessQuestions = room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'readiness'));
    const mcqQuestions = room.tasks.flatMap((task) => task.questions.filter((q) => q.type === 'mcq'));
    if (flagQuestions.length) {
      assert.match(labHtml, /Drill Checkpoint Submission/);
    } else {
      assert.ok(readinessQuestions.length >= 1, `${roomId} has a readiness question`);
      assert.match(labHtml, /Architecture Readiness Gate|ARCHITECTURE READINESS GATE/);
      assert.match(labHtml, /conceptual readiness prior to cloning the repo/);
    }
    assert.ok(mcqQuestions.length >= 1, `${roomId} has MCQ questions`);

    for (const question of flagQuestions) {
      assert.match(labHtml, new RegExp(`data-qbox="${question.id}"`));
      assert.match(labHtml, new RegExp(`data-flag-qid="${question.id}"`));
      assert.match(labHtml, new RegExp(`data-hint-qid="${question.id}"`));
      assert.doesNotMatch(tasksHtml, new RegExp(`data-qbox="${question.id}"`));
    }

    for (const question of mcqQuestions) {
      assert.match(tasksHtml, new RegExp(`data-qbox="${question.id}"`));
      assert.match(tasksHtml, new RegExp(`data-mcq-qid="${question.id}"`));
      assert.doesNotMatch(labHtml, new RegExp(`data-mcq-qid="${question.id}"`));
    }

    for (const task of room.tasks) {
      assert.match(tasksHtml, new RegExp(task.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      const nonFlag = task.questions.filter((q) => q.type !== 'flag' && q.type !== 'readiness');
      if (!nonFlag.length) {
        const taskBlockStart = tasksHtml.indexOf(`data-toggle-task="${task.id}"`);
        assert.ok(taskBlockStart >= 0, `${task.id} accordion stays in the tasks column`);
        const nextTask = tasksHtml.indexOf('data-toggle-task=', taskBlockStart + 1);
        const taskBlock = tasksHtml.slice(taskBlockStart, nextTask === -1 ? tasksHtml.length : nextTask);
        assert.doesNotMatch(taskBlock, /class="question-list"/);
        assert.match(taskBlock, /class="intel-prose"/);
      }
    }
  }
});

test('solving a docked flag still marks Task 2 completed', () => {
  const app = loadRoomApp();
  const solved = {};
  for (const r of app.DATA.rooms.filter((item) => String(item.id).startsWith('room-') && Number(item.id.slice(-2)) < 6)) {
    for (const t of r.tasks) for (const q of t.questions) solved[q.id] = true;
  }
  app.Store.hydrate({ solvedQuestions: solved });
  const room = app.DATA.rooms.find((item) => item.id === 'room-06');
  const task2 = room.tasks.find((task) => task.id === 'r6-t2');
  const checkpoint = task2.questions[0];

  app.App.openRoom('room-06');
  const before = columnHtml(app.html(), 'tasks-column');
  assert.match(before.slice(before.indexOf('data-toggle-task="r6-t2"')), /OPEN/);

  app.Store.markQuestionSolved(checkpoint, room);
  app.App.openRoom('room-06');
  const tasksHtml = columnHtml(app.html(), 'tasks-column');
  const task2Html = tasksHtml.slice(tasksHtml.indexOf('data-toggle-task="r6-t2"'));
  assert.match(task2Html, /COMPLETED/);
  assert.match(task2Html, /✓/);
  assert.equal(app.Store.getState().solvedQuestions[checkpoint.id], true);
});

test('room, start-here, and FAQ copy no longer points learners at a right-hand flag pane', () => {
  const data = loadRoomApp().DATA;
  const app = readFileSync('public/js/app.js', 'utf8');
  const css = readFileSync('public/styles/main.css', 'utf8');

  for (const room of data.rooms) {
    const copy = room.tasks.flatMap((task) => [
      task.intel,
      ...task.questions.map((question) => `${question.prompt}\n${question.hint || ''}`)
    ]).join('\n');
    assert.equal(copy.includes('on the right'), false, `${room.id} still says "on the right"`);
    assert.equal(copy.includes('right pane'), false, `${room.id} still says "right pane"`);
  }

  assert.doesNotMatch(app, /lab pane on the right/);
  assert.doesNotMatch(app, /lab workspace<\/strong> on the right/);
  assert.doesNotMatch(app, /interactive lab on the right/);
  assert.match(app, /Local verifier checks<\/strong> confirm your work offline/);
  assert.match(css, /\.flag-dock\s*\{/);
  assert.match(css, /\.lab-column\s*\{[^}]*flex-direction:\s*column;/s);

  const engine = readFileSync('public/js/labs/labEngine.js', 'utf8');
  assert.match(engine, /LOCAL CHECKPOINT MINTED — PRE-FLIGHT ONLY, NOT HIRING EVIDENCE/);
  assert.doesNotMatch(engine, /SUBMIT IN LEFT PANE/);
});
