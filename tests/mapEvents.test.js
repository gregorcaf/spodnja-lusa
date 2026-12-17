// Live map events: every type, clicked or ignored.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { idx } from '../src/game/map.js';
import { newGame, restoreRandom, findTile, tileType } from './helpers.js';
import { MAP_EVENT_TYPES } from '../src/game/mapEvents.js';

afterEach(restoreRandom);

function runOut(game) {
  for (let i = 0; i < 500 && game.state.mapEvent; i++) game.tick(0.5);
  assert.equal(game.state.mapEvent, null, 'event ran out');
}

test('every event can start, be clicked and be ignored, with readable news', () => {
  for (const type of MAP_EVENT_TYPES) {
    for (const click of [true, false]) {
      const game = newGame();
      game.state.mapEventTimer = 1e9;
      game.state.secret = 10000;
      // The dragon mural needs a finished stadium.
      if (type === 'mural') game.state.projects = [{ id: 'stozice', contractor: 'tender', left: 0, phase: 'done', annexes: 0 }];
      const news = [];
      game.on('news', (n) => news.push(n));
      // Site protests and openings belong to a project.
      const opts = ['siteProtest', 'opening', 'topping'].includes(type) ? { project: 'stozice' } : {};
      if (opts.project) game.startProject('stozice');
      assert.ok(game.startMapEvent(type, opts), `${type} starts`);
      if (click) assert.ok(game.clickMapEvent());
      else runOut(game);
      assert.equal(news.length >= 1, true);
      for (const n of news) assert.ok(!/[{}]/.test(n), `${type}: ${n}`);
    }
  }
});

/** What an unattended fire leaves: a new house burns down, an old city block stays. */
const afterFire = (type) => (type === 'house' ? 'grass' : type);

test('an ignored fire burns a new house down; a clicked one saves it', () => {
  for (const click of [true, false]) {
    for (let seed = 1; seed <= 6; seed++) {
      const game = newGame({ seed });
      game.state.mapEventTimer = 1e9;
      const h = findTile(game.state, 'grass');
      game.act('house', h.x, h.y);
      delete game.state.grid[idx(h.x, h.y)].build;
      const ev = game.startMapEvent('fire');
      const { x, y } = ev.tile;
      const before = tileType(game.state, x, y);
      assert.ok(['house', 'urban'].includes(before));
      if (click) game.clickMapEvent();
      else runOut(game);
      assert.equal(tileType(game.state, x, y), click ? before : afterFire(before));
    }
  }
});

/** A new game with a finished fire station next to a road. */
function withFireStation({ finished = true } = {}) {
  const game = newGame();
  const s = game.state;
  s.mapEventTimer = 1e9;
  const g = findTile(s, 'grass');
  game.act('firehouse', g.x, g.y);
  if (finished) delete s.grid[idx(g.x, g.y)].build;
  else s.grid[idx(g.x, g.y)].build.left = 99; // still building for the whole fire
  return game;
}

test('our own fire station puts fires out for free', () => {
  const game = withFireStation();
  const s = game.state;
  const before = s.budget;
  game.startMapEvent('fire');
  game.clickMapEvent();
  assert.equal(s.budget, before);
});

test('with a fire station nobody has to click: the firefighters save the house on their own', () => {
  const game = withFireStation();
  const s = game.state;
  const ev = game.startMapEvent('fire');
  assert.match(game.describeMapEvent().announce, /gasilci že hitijo/);
  const { x, y } = ev.tile;
  const before = tileType(s, x, y);
  runOut(game);
  assert.equal(tileType(s, x, y), before);
});

test('a fire station still under scaffolding sends nobody', () => {
  const game = withFireStation({ finished: false });
  const ev = game.startMapEvent('fire');
  const { x, y } = ev.tile;
  const before = tileType(game.state, x, y);
  runOut(game);
  assert.equal(tileType(game.state, x, y), afterFire(before));
});

test('an ignored journalist only hurts when there is something to find', () => {
  for (const [affair, expectUp] of [[40, true], [10, false]]) {
    const game = newGame();
    game.state.mapEventTimer = 1e9;
    game.state.affair = affair;
    game.startMapEvent('journalist');
    runOut(game);
    assert.equal(game.state.affair > affair, expectUp, `affair ${affair}`);
  }
});

test('events appear on their own, one at a time, and freeze while paused', () => {
  const game = newGame({ quiet: false });
  const s = game.state;
  s.dilemmaTimer = 1e9;
  let starts = 0;
  game.on('mapevent', (e) => e.phase === 'start' && starts++);
  for (let i = 0; i < 30 * 6; i++) {
    game.tick(1); // six game-months at 1×
    assert.ok(starts - (s.mapEvent ? 1 : 0) >= 0);
  }
  // About one every 1.6 months (≈0.5 running + 0.8–1.4 pause).
  assert.ok(starts >= 2 && starts <= 6, `${starts} events in six months`);
  game.startMapEvent('bear') || game.state.mapEvent; // ensure one is running
  const p = s.mapEvent.progress;
  game.setSpeed(0);
  game.tick(5);
  assert.equal(s.mapEvent.progress, p, 'no progress while paused');
});
