// Public buildings with their own rules: clinic, police, shop and the education ladder.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, restoreRandom, findTile } from './helpers.js';
import { CONFIG } from '../src/config.js';
import { idx, districtOf, DISTRICTS } from '../src/game/map.js';
import { monthlyIncome } from '../src/game/stats.js';
import { applyMonthlyUnrest, BURNABLE } from '../src/game/unrest.js';
import { applyMonthlyServices } from '../src/game/services.js';

afterEach(restoreRandom);

/** Builds `type` next to a road in `district` (or anywhere) and opens it at once. */
function place(game, type, district = null) {
  const s = game.state;
  s.budget = Math.max(s.budget, 1e7);
  const p = findTile(s, 'grass', (x, y) => district == null || districtOf(x, y) === district);
  const res = game.act(type, p.x, p.y);
  assert.ok(res.ok, `${type}: ${res.reason}`);
  delete s.grid[idx(p.x, p.y)].build;
  return p;
}

const avgHappy = (s) => s.citizens.reduce((a, c) => a + c.happy, 0) / s.citizens.length;

test('a working clinic lifts everyone a little every month', () => {
  const game = newGame();
  const s = game.state;
  for (const c of s.citizens) c.happy = 50;
  applyMonthlyServices(s);
  assert.equal(avgHappy(s), 50);
  place(game, 'clinic');
  for (const c of s.citizens) c.happy = 50;
  applyMonthlyServices(s);
  assert.equal(avgHappy(s), 50 + CONFIG.services.clinicMonthlyHappy);
});

test('riots burn nothing where a police station stands', () => {
  const game = newGame();
  const s = game.state;
  for (const d of DISTRICTS) place(game, 'police', d.id);
  s.unrest = 'riot';
  const burnable = () => s.grid.filter((t) => BURNABLE.includes(t.type)).length;
  const before = burnable();
  for (let i = 0; i < 10; i++) {
    const { damage } = applyMonthlyUnrest(s);
    assert.equal(damage.type, null);
    assert.equal(damage.cost, 0);
    assert.match(damage.news, /Policija/);
  }
  assert.equal(burnable(), before);
});

test('police halves the cost of protest vandalism', () => {
  const game = newGame();
  const s = game.state;
  s.unrest = 'protest';
  const without = applyMonthlyUnrest(s).damage.cost;
  place(game, 'police');
  s.unrest = 'protest'; // building re-checks the unrest level
  const withPolice = applyMonthlyUnrest(s).damage.cost;
  assert.equal(without, CONFIG.unrest.protestVandalism);
  assert.equal(withPolice, Math.round(CONFIG.unrest.protestVandalism * CONFIG.services.policeVandalismShare));
});

test('a shop cheers up its own district every month', () => {
  const game = newGame();
  const s = game.state;
  const p = place(game, 'shop', 0);
  for (const c of s.citizens) c.happy = 50;
  applyMonthlyServices(s);
  const home = s.citizens.filter((c) => c.home === districtOf(p.x, p.y));
  const others = s.citizens.filter((c) => c.home !== districtOf(p.x, p.y));
  assert.ok(home.every((c) => c.happy === 50 + CONFIG.services.shopMonthlyHappy));
  assert.ok(others.every((c) => c.happy === 50));
});

test('the education ladder: each step needs the previous one', async () => {
  const { educationLevel, educationIncome } = await import('../src/game/education.js');
  const game = newGame();
  const s = game.state;
  s.budget = 1e7;
  const p = findTile(s, 'grass');
  // A school without a kindergarten: no.
  assert.equal(game.act('school', p.x, p.y).ok, false);
  assert.equal(educationIncome(s), 0);
  for (const type of ['kindergarten', 'school', 'highschool', 'faculty']) place(game, type);
  assert.equal(educationLevel(s), 4);
  // The higher the education, the more each household brings in.
  const inc = monthlyIncome(s);
  assert.ok(inc.education > 0);
  assert.equal(inc.education, CONFIG.education.perHousehold[4] * inc.houses);
});

test('a road dragged across the map is one L-shaped stretch, existing roads are skipped', async () => {
  const { roadPath } = await import('../src/game/roads.js');
  const path = roadPath({ x: 2, y: 2 }, { x: 5, y: 3 });
  assert.deepEqual(path, [{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }, { x: 5, y: 2 }, { x: 5, y: 3 }]);
  const game = newGame();
  const s = game.state;
  s.budget = 1e7;
  const a = findTile(s, 'grass');
  const before = s.budget;
  const res = game.actMany('road', [a, a]); // the second tile is already road by then
  assert.equal(res.built, 1);
  assert.equal(before - s.budget, CONFIG.buildings.road.cost);
  // Without money the stretch stops.
  s.budget = 0;
  const b = findTile(s, 'grass');
  assert.equal(game.actMany('road', [b]).ok, false);
});

test('a bike-share station cheers up its district every month', () => {
  const game = newGame();
  const s = game.state;
  const p = place(game, 'bikes');
  for (const c of s.citizens) c.happy = 50;
  applyMonthlyServices(s);
  const d = districtOf(p.x, p.y);
  assert.ok(s.citizens.filter((c) => c.home === d).every((c) => c.happy === 50 + CONFIG.services.bikesMonthlyHappy));
  assert.ok(s.citizens.filter((c) => c.home !== d).every((c) => c.happy === 50));
});

test('tourist apartments pay well, and their neighbours grow envious every month', () => {
  const game = newGame();
  const s = game.state;
  const base = monthlyIncome(s).business;
  const p = place(game, 'apartments');
  assert.equal(monthlyIncome(s).business - base, CONFIG.buildings.apartments.income);
  for (const c of s.citizens) c.envy = 20;
  applyMonthlyServices(s);
  const d = districtOf(p.x, p.y);
  assert.ok(s.citizens.filter((c) => c.home === d).every((c) => c.envy === 20 + CONFIG.services.apartmentsMonthlyEnvy));
  assert.ok(s.citizens.filter((c) => c.home !== d).every((c) => c.envy === 20));
});

test('a parking garage earns parking fees', () => {
  const game = newGame();
  const s = game.state;
  const base = monthlyIncome(s).business;
  place(game, 'garage');
  assert.equal(monthlyIncome(s).business - base, CONFIG.buildings.garage.income);
});
