import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  homepageSeo,
  builder01ToolArgSafetyNote,
  builder01OptionalToolArgWalkthrough,
  room01BuilderAttackLine,
  builder07OverBudgetStopSentence,
  builderIndexAttackMap
} from '../public/js/data/rooms.config.js';

function htmlFor(route) {
  return readFileSync(`public${route}/index.html`, 'utf8');
}

test('BUILDER-01 teaches tool-argument safety without changing the graded loop', () => {
  const page = htmlFor('/builder/01');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  const starter = readFileSync('public/js/builderHandsOn.js', 'utf8');
  assert.match(page, /data-builder01-tool-arg-safety/);
  assert.match(page, /A tool argument is data, not an instruction/);
  assert.match(page, /Validate arguments and refuse a call whose arguments carry instruction-like content/);
  assert.match(page, /BUILDER-03 tests unsafe tool arguments/);
  assert.match(page, /ROOM-01 covers injection/);
  assert.match(page, /Optional local walkthrough, ungraded/);
  assert.match(page, /does not complete BUILDER-01/);
  assert.equal(page.includes(builder01ToolArgSafetyNote), true);
  assert.equal(page.includes(builder01OptionalToolArgWalkthrough), true);
  assert.match(appLite, /data-builder01-tool-arg-safety/);
  assert.match(starter, /function runAgentLoop\(goal, mockModel, tools, options\)/);
  assert.doesNotMatch(page, /bld01-q4/);
});

test('ROOM-01 names the Builder pieces it attacks', () => {
  const page = htmlFor('/room/01');
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(page, /data-room01-builder-attack/);
  assert.equal(page.includes(room01BuilderAttackLine), true);
  assert.match(page, /BUILDER-01 loop/);
  assert.match(page, /BUILDER-03 later scores unsafe tool arguments and refusals/);
  assert.match(app, /data-room01-builder-attack/);
});

test('homepage title is the agent-building line and the description keeps the counts', () => {
  const seo = homepageSeo();
  const index = readFileSync('public/index.html', 'utf8');
  assert.equal(seo.title, 'SpaceEggz — learn to build AI agents, then attack what you built');
  assert.equal(seo.description, 'Free, hands-on AI agent engineering and security curriculum built around fail-closed verifiers, cryptographic gates, and CI-verified proof of work.');
  assert.ok(seo.description.length <= 160);
  assert.match(index, /<title>SpaceEggz — learn to build AI agents, then attack what you built<\/title>/);
  assert.match(index, /property="og:title" content="SpaceEggz — learn to build AI agents, then attack what you built"/);
  assert.match(index, /name="twitter:title" content="SpaceEggz — learn to build AI agents, then attack what you built"/);
  assert.match(index, /name="description" content="Free, hands-on AI agent engineering and security curriculum built around fail-closed verifiers, cryptographic gates, and CI-verified proof of work\."/);
  assert.match(index, /3 beginner lessons, 5 Foundations Primer modules, 8 builder lessons, 4 intermediate rooms, and 6 mastery rooms/);
  assert.doesNotMatch(index, /<title>SpaceEggz — Beginner 3, Builder 8/);
});

test('BUILDER-07 says to stop when overBudget is true', () => {
  const page = htmlFor('/builder/07');
  const walk = readFileSync('public/js/data/lessonWalkthroughs.js', 'utf8');
  const playbook = readFileSync('public/js/data/playbookData.js', 'utf8');
  const readme = readFileSync('templates/builder-07-tracing/README.md', 'utf8');
  assert.match(readme, /overBudget/);
  assert.equal(builder07OverBudgetStopSentence, 'When overBudget is true, stop and do not start another model call.');
  assert.match(page, /When <code>overBudget<\/code> is true, stop and do not start another model call/);
  assert.match(walk, /When <code>overBudget<\/code> is true, stop and do not start another model call/);
  assert.match(playbook, /When overBudget is true, stop and do not start another model call/);
});

test('builder index maps security rooms to the Builder pieces they attack', () => {
  const page = htmlFor('/builder');
  const appLite = readFileSync('public/js/appLite.js', 'utf8');
  assert.match(page, /data-builder-attack-map/);
  assert.equal(page.includes(builderIndexAttackMap), true);
  assert.match(page, /ROOM-01 attacks unconstrained or injected tool calls in a BUILDER-01-style loop/);
  assert.match(page, /ROOM-00 is a fail-closed JSONL triage and verifier-contract lesson/);
  assert.match(page, /ROOM-04 attacks the BUILDER-06 planner, worker, and reviewer triad/);
  assert.match(page, /ROOM-03 is a cryptographic HITL approval gate and does not map to a Builder lesson/);
  assert.doesNotMatch(page, /ROOM-00 and ROOM-01 attack unconstrained or injected tool calls/);
  assert.match(appLite, /data-builder-attack-map/);
});
