// The city's big projects and district services.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, restoreRandom } from './helpers.js';
import { PROJECTS, CONTRACTORS } from '../src/game/content/projects.js';
import { projectDistrict, projectState } from '../src/game/projects.js';
import { monthlyIncome, monthlyExpenses } from '../src/game/stats.js';
import { DISTRICTS, idx } from '../src/game/map.js';

afterEach(restoreRandom);

/** Months pass with a content city (no riots or early elections getting in the way). */
function untilDone(game, id) {
  const s = game.state;
  for (let i = 0; i < 40 && projectState(s, id).phase !== 'done'; i++) {
    for (const c of s.citizens) Object.assign(c, { happy: 80, envy: 0 });
    s.nextElectionAt = s.monthIndex + 24;
    game.nextMonth();
  }
}

test('every project has a real place, a district and readable texts', () => {
  for (const p of PROJECTS) {
    assert.ok(projectDistrict(p) >= 0, `${p.id} has a district`);
    for (const t of [p.name, p.desc, p.done]) assert.ok(t && !/[{}]/.test(t), p.id);
  }
});

test('a project costs money up front, takes months and then pays (or costs) every month', () => {
  const game = newGame({ seed: 3 });
  const s = game.state;
  s.budget = 1e6;
  const p = PROJECTS.find((q) => q.id === 'stozice');
  const before = s.budget;
  assert.ok(game.startProject('stozice', 'tender').ok);
  assert.equal(before - s.budget, p.cost);
  assert.equal(game.startProject('stozice', 'tender').ok, false, 'not twice');
  const income = monthlyIncome(s).business;
  untilDone(game, 'stozice');
  assert.equal(projectState(s, 'stozice').phase, 'done');
  assert.equal(monthlyIncome(s).business - income, p.monthly);
});

test("the cousin's firm is cheaper, fills the secret account and raises the affair risk", () => {
  const game = newGame();
  const s = game.state;
  s.budget = 1e6;
  const p = PROJECTS.find((q) => q.id === 'rog');
  const c = CONTRACTORS.cousin;
  const [budget, secret, affair] = [s.budget, s.secret, s.affair];
  assert.ok(game.startProject('rog', 'cousin').ok);
  assert.equal(budget - s.budget, Math.round(p.cost * c.costFactor));
  assert.equal(s.secret - secret, Math.round(p.cost * c.secretShare));
  assert.equal(s.affair - affair, c.affair);
});

test('a finished project with upkeep shows up in the expenses', () => {
  const game = newGame({ seed: 5 });
  const s = game.state;
  s.budget = 1e6;
  const upkeep = monthlyExpenses(s).upkeep;
  game.startProject('tram', 'tender');
  untilDone(game, 'tram');
  assert.equal(monthlyExpenses(s).upkeep - upkeep, -PROJECTS.find((q) => q.id === 'tram').monthly);
});

test('a district service is built on a free plot of that district', async () => {
  const { districtOf } = await import('../src/game/map.js');
  const game = newGame();
  const s = game.state;
  s.budget = 1e6;
  const d = DISTRICTS.find((x) => x.name === 'Šiška').id;
  const res = game.buildService('kindergarten', d);
  assert.ok(res.ok, res.reason);
  assert.equal(districtOf(res.x, res.y), d);
  assert.equal(s.grid[idx(res.x, res.y)].type, 'kindergarten');
  assert.equal(s.grid[idx(res.x, res.y)].service, true);
});
