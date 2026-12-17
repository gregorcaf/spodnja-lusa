// Population, blocks of flats and the factory threshold.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, restoreRandom, findTile } from './helpers.js';
import { CONFIG } from '../src/config.js';
import { idx } from '../src/game/map.js';
import { population, households } from '../src/game/population.js';
import { monthlyIncome } from '../src/game/stats.js';

afterEach(restoreRandom);

function finish(game, p) {
  delete game.state.grid[idx(p.x, p.y)].build;
}

test('the city starts with its real residents and a few large tax households', () => {
  const { state } = newGame();
  const pop = population(state);
  assert.ok(pop > 250000 && pop < 320000, `about 285.000 residents, got ${pop}`);
  assert.equal(households(state), Math.round(pop / CONFIG.population.urbanPerHousehold));
});

test('houses and flats add residents once built; demolishing removes them', () => {
  const game = newGame();
  const s = game.state;
  const start = population(s);
  const per = CONFIG.population.perHousehold;
  const h = findTile(s, 'grass');
  game.act('house', h.x, h.y);
  assert.equal(population(s), start, 'empty while under scaffolding');
  finish(game, h);
  assert.equal(population(s), start + per);
  const f = findTile(s, 'grass');
  game.act('flats', f.x, f.y);
  finish(game, f);
  assert.equal(population(s), start + per + CONFIG.population.flatsHouseholds * per);
  game.act('demolish', h.x, h.y);
  assert.equal(population(s), start + CONFIG.population.flatsHouseholds * per);
});

test('tax is paid per household, so a block of flats pays several times', () => {
  const game = newGame();
  const s = game.state;
  const before = monthlyIncome(s).taxes;
  const f = findTile(s, 'grass');
  game.act('flats', f.x, f.y);
  finish(game, f);
  assert.equal(monthlyIncome(s).taxes - before, CONFIG.population.flatsHouseholds * CONFIG.taxes.start);
});

test('support and elections are scaled to the population', async () => {
  const { supportPeople, supportCount } = await import('../src/game/stats.js');
  const { runElection } = await import('../src/game/elections.js');
  const game = newGame();
  const s = game.state;
  assert.equal(supportPeople(s), Math.round((supportCount(s) / s.citizens.length) * population(s)));
  // A popular mayor: votes add up to the whole population, and more residents mean more votes.
  for (const c of s.citizens) c.happy = 90;
  const small = runElection(s);
  assert.equal(small.mayor + small.opponent, population(s));
  assert.ok(small.won);
  const f = findTile(s, 'grass');
  game.act('flats', f.x, f.y);
  finish(game, f);
  const big = runElection(s);
  assert.ok(big.mayor > small.mayor, 'more residents, more votes');
});

test('a populous district weighs more in the election', async () => {
  const { runElection } = await import('../src/game/elections.js');
  const { districtPopulation } = await import('../src/game/population.js');
  const game = newGame();
  const s = game.state;
  const pops = districtPopulation(s);
  const total = pops.reduce((a, b) => a + b, 0);
  const share = (ids) => ids.reduce((a, id) => a + pops[id], 0) / total;
  // The biggest districts love the mayor, the rest hate him: votes follow residents, not districts.
  const order = pops.map((p, id) => id).sort((a, b) => pops[b] - pops[a]);
  const big = [];
  while (share(big) <= 0.55) big.push(order[big.length]);
  assert.ok(big.length < pops.length / 2, 'fewer than half of the districts');
  for (const c of s.citizens) {
    const fan = big.includes(c.home);
    c.happy = fan ? 100 : 0;
    c.envy = fan ? 0 : 100;
  }
  assert.equal(runElection(s).won, true, 'the populous minority of districts decides');
});
