import test from 'node:test';
import assert from 'node:assert/strict';
import { navViewForPath } from '../public/js/data/rooms.config.js';

test('nav active view is derived from the route for every primary item', () => {
  assert.equal(navViewForPath('/'), 'dashboard');
  assert.equal(navViewForPath('/learning-path'), 'rooms');
  assert.equal(navViewForPath('/beginner'), 'beginner');
  assert.equal(navViewForPath('/beginner/01'), 'beginner');
  assert.equal(navViewForPath('/foundations'), 'foundations');
  assert.equal(navViewForPath('/builder'), 'builder');
  assert.equal(navViewForPath('/builder/01'), 'builder');
  assert.equal(navViewForPath('/builder/08'), 'builder');
  assert.equal(navViewForPath('/intermediate'), 'intermediate');
  assert.equal(navViewForPath('/room/00'), 'intermediate');
  assert.equal(navViewForPath('/mastery'), 'mastery');
  assert.equal(navViewForPath('/room/04'), 'mastery');
  assert.equal(navViewForPath('/field-manual'), 'codex');
  assert.equal(navViewForPath('/capstone'), 'capstone');
  assert.equal(navViewForPath('/operator/reference'), 'operator');
  assert.equal(navViewForPath('/privacy'), null);
  assert.equal(navViewForPath('/terms'), null);
});
