// Core rules: initial map, building, envy, the monthly turn.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, restoreRandom, tileType, findTile } from './helpers.js';
import { CONFIG } from '../src/config.js';
import { districtOf, DISTRICTS, idx } from '../src/game/map.js';
import { traitsOf } from '../src/game/districts.js';
import { monthlyIncome, monthlyExpenses, countTiles } from '../src/game/stats.js';
import { BUILD_ERRORS } from '../src/game/texts.js';

afterEach(restoreRandom);

test('the city starts as baked: districts, citizens, no new buildings yet', () => {
  const { state } = newGame();
  assert.equal(state.citizens.length, DISTRICTS.length * CONFIG.citizens.perDistrict);
  assert.equal(countTiles(state, 'house'), 0);
  assert.ok(countTiles(state, 'urban') > 1000);
  assert.ok(countTiles(state, 'landmark') > 10);
  assert.equal(state.budget, CONFIG.economy.startBudget);
  assert.deepEqual([state.month, state.year], [3, 2026]); // April 2026
  for (const d of DISTRICTS) assert.equal(state.citizens.filter((c) => c.home === d.id).length, CONFIG.citizens.perDistrict, d.name);
});

test('roundabouts go on roads, buildings on meadows and brownfields; the old city stays', () => {
  const game = newGame();
  const s = game.state;
  const grass = findTile(s, 'grass');
  const road = findTile(s, 'road');
  const urban = findTile(s, 'urban');
  const water = findTile(s, 'water');
  const landmark = findTile(s, 'landmark');
  const brownfield = findTile(s, 'brownfield');
  assert.equal(game.act('roundabout', grass.x, grass.y).reason, BUILD_ERRORS.roundaboutNeedsRoad);
  assert.equal(game.act('house', road.x, road.y).reason, BUILD_ERRORS.occupied);
  assert.equal(game.act('house', urban.x, urban.y).reason, BUILD_ERRORS.fixed.urban);
  assert.equal(game.act('house', water.x, water.y).reason, BUILD_ERRORS.fixed.water);
  assert.equal(game.act('demolish', urban.x, urban.y).reason, BUILD_ERRORS.fixed.urban);
  assert.equal(game.act('demolish', landmark.x, landmark.y).reason, BUILD_ERRORS.fixed.landmark);
  assert.ok(game.act('house', brownfield.x, brownfield.y).ok);
  assert.ok(game.act('roundabout', road.x, road.y).ok);
  assert.equal(tileType(s, road.x, road.y), 'roundabout');
  assert.equal(s.budget, CONFIG.economy.startBudget - CONFIG.buildings.roundabout.cost - CONFIG.buildings.house.cost);
});

test('building makes the home district happy and the others envious (rivals and envious districts more)', () => {
  const game = newGame();
  const s = game.state;
  const bez = DISTRICTS.find((d) => d.name === 'Bežigrad');
  const spot = findTile(s, 'grass', (x, y) => districtOf(x, y) === bez.id);
  const before = s.citizens.map((c) => ({ happy: c.happy, envy: c.envy }));
  game.act('house', spot.x, spot.y);
  const b = CONFIG.buildings.house;
  const e = CONFIG.envy;
  for (const c of s.citizens) {
    const old = before[c.id];
    if (c.home === bez.id) assert.ok(Math.abs(c.happy - Math.min(100, old.happy + b.homeHappy)) < 1e-9);
    else {
      const factor = e.multiplier * traitsOf(c.home).envy * (bez.rivals.includes(c.home) ? e.rivalMultiplier : 1);
      assert.ok(Math.abs(c.envy - Math.min(100, old.envy + b.envyElse * factor)) < 1e-9, `${c.name} envy`);
    }
  }
});

test('everyone is envious of the Center', () => {
  const center = DISTRICTS.find((d) => d.name === 'Center');
  assert.equal(center.rivals.length, DISTRICTS.length - 1);
});

test('the castle is in the Center, Stožice in Bežigrad', async () => {
  const { landmarkById } = await import('../src/game/map.js');
  const name = (l) => DISTRICTS[districtOf(l.x, l.y)].name;
  assert.equal(name(landmarkById('grad')), 'Center');
  assert.equal(name(landmarkById('stozice')), 'Bežigrad');
  assert.equal(name(landmarkById('presernov')), 'Center');
});

test('bridges count as roads and connect both banks', async () => {
  const { roadNetwork } = await import('../src/game/roads.js');
  const { state } = newGame();
  const net = roadNetwork(state);
  const bridges = state.grid.map((t, i) => (t.type === 'bridge' && !t.landmark ? i : -1)).filter((i) => i >= 0);
  assert.ok(bridges.length > 10);
  for (const i of bridges) assert.ok(net.has(i), 'every road bridge is on the network');
});

test('one month: income, expenses and the slow drift of moods', () => {
  const game = newGame();
  const s = game.state;
  const income = monthlyIncome(s).total;
  const expenses = monthlyExpenses(s).total;
  const envyBefore = s.citizens[0].envy;
  const happyBefore = s.citizens[0].happy;
  const report = game.nextMonth();
  assert.equal(report.balance, income - expenses);
  assert.equal(s.budget, CONFIG.economy.startBudget + income - expenses);
  assert.equal(s.month, 4);
  const m = CONFIG.month;
  // Envy drifts up (more in envious districts) and relaxes a little toward its resting level.
  const drifted = envyBefore + m.envyDrift * traitsOf(s.citizens[0].home).envy;
  assert.ok(Math.abs(s.citizens[0].envy - Math.min(100, drifted + (m.envyRest - drifted) * m.envyPull)) < 1e-9);
  const expectedHappy = happyBefore + (m.happinessTarget - happyBefore) * m.happinessPull;
  assert.ok(Math.abs(s.citizens[0].happy - expectedHappy) < 1e-9);
});

test('inns and factories earn money every month', () => {
  const game = newGame();
  const s = game.state;
  const base = monthlyIncome(s).business;
  const a = findTile(s, 'grass');
  game.act('factory', a.x, a.y);
  const b = findTile(s, 'grass');
  game.act('inn', b.x, b.y);
  assert.equal(monthlyIncome(s).business - base, CONFIG.buildings.factory.income + CONFIG.buildings.inn.income);
});

test('the build menu knows which buildings are locked or too expensive', async () => {
  const { toolBlocked } = await import('../src/game/building.js');
  const game = newGame();
  const s = game.state;
  s.budget = 50000;
  assert.equal(toolBlocked(s, 'house'), null);
  assert.equal(toolBlocked(s, 'hall').kind, 'money');
  assert.equal(toolBlocked(s, 'school').kind, 'locked', 'a school needs a kindergarten first');
});
