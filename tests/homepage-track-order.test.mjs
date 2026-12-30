import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { learningPathOrder } from '../public/js/data/rooms.config.js';

const CANONICAL = ['beginner', 'foundations', 'builder', 'intermediate', 'mastery'];

test('canonical learning path order is Beginner, Foundations, Builder, Intermediate, Mastery', () => {
  assert.deepEqual(learningPathOrder, CANONICAL);
});

test('prerendered homepage track cards follow the canonical learning path order', () => {
  const html = readFileSync('public/index.html', 'utf8');
  const choices = [...html.matchAll(/data-homepage-choice="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(choices, CANONICAL);
});

test('homepage chooser source renders cards from the canonical learning path order', () => {
  const app = readFileSync('public/js/app.js', 'utf8');
  assert.match(app, /learningPathOrder/);
  assert.match(app, /data-homepage-choice="foundations"/);
});
