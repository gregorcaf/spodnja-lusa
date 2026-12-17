// Ticker filler news: shuffled deck, seasonal stories only in their season.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { restoreRandom, seedRandom } from './helpers.js';
import { NewsDeck } from '../src/game/newsDeck.js';
import { FIXED_NEWS, SEASON_NEWS } from '../src/game/texts.js';

afterEach(restoreRandom);

test('every story appears once per round', () => {
  seedRandom(3);
  const deck = new NewsDeck(() => 'summer');
  const total = FIXED_NEWS.length + SEASON_NEWS.summer.length;
  const round = Array.from({ length: total }, () => deck.next());
  assert.equal(new Set(round).size, total);
});

test('the order is random and never repeats a story back to back', () => {
  seedRandom(5);
  const deck = new NewsDeck(() => 'winter');
  const seen = Array.from({ length: 500 }, () => deck.next());
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  const first = seen.slice(0, 10);
  assert.notDeepEqual(first, FIXED_NEWS.slice(0, 10));
});

test('seasonal stories only appear in their season', () => {
  seedRandom(7);
  const deck = new NewsDeck(() => 'autumn');
  const round = Array.from({ length: 200 }, () => deck.next());
  for (const other of ['winter', 'spring', 'summer']) {
    for (const story of SEASON_NEWS[other]) assert.ok(!round.includes(story), story);
  }
  assert.ok(SEASON_NEWS.autumn.every((story) => round.includes(story)));
});

test('no duplicate stories in the news lists', () => {
  const all = [...FIXED_NEWS, ...Object.values(SEASON_NEWS).flat()];
  assert.equal(new Set(all).size, all.length);
});

// --- Večernik ------------------------------------------------------------------------------------

test('Večernik writes about the city as it is, with every placeholder filled', async () => {
  const { newGame } = await import('./helpers.js');
  const { cityHeadlines } = await import('../src/game/headlines.js');
  const game = newGame();
  const s = game.state;
  const quiet = cityHeadlines(s);
  assert.ok(quiet.length >= 2, 'always the column and Maribor');
  // A busy city: a late site, debt, graffiti, a high tax, a campaign with a promise.
  s.budget = 1e6;
  game.startProject('tram');
  s.projects[0].annexes = 3;
  s.budget = -40000;
  s.graffiti = [{ x: 1, y: 1, d: 0 }, { x: 2, y: 2, d: 0 }];
  s.taxRate = 700;
  s.campaign = true;
  s.opponentId = 3;
  s.promises = [{ kind: 'tax', target: 300, label: 'Davek ne bo višji od 300 €', term: s.term, status: 'open' }];
  const busy = cityHeadlines(s);
  for (const h of busy) assert.ok(!/[{}]/.test(h), h);
  for (const topic of [/zamuja|kdaj bo/, /dolguje|Obresti/, /grafitov/, /Davek je/, /anketa: .*župan|Anketa Večernika: župan/i, /Davek ne bo višji od 300 €/]) {
    assert.ok(busy.some((h) => topic.test(h)), `about: ${topic}`);
  }
});

test('the ticker alternates Večernik headlines with filler stories', () => {
  seedRandom(2);
  const deck = new NewsDeck(() => 'spring', () => ['A', 'B', 'C']);
  const items = Array.from({ length: 6 }, () => deck.nextItem());
  assert.deepEqual(items.map((i) => i.paper), [true, false, true, false, true, false]);
  assert.equal(new Set(items.filter((i) => i.paper).map((i) => i.text)).size, 3, 'no headline twice in a row');
});
