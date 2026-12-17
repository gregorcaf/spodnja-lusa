// The election campaign: promises, the opponent's attacks and the TV debate.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, restoreRandom } from './helpers.js';
import { CONFIG } from '../src/config.js';
import { DILEMMAS } from '../src/game/content/dilemmas.js';
import { setTaxRate } from '../src/game/taxes.js';
import { settlePromises, weakSpot, checkPromises, debateCards } from '../src/game/campaign.js';
import { drawDilemma } from '../src/game/dilemmas.js';

afterEach(restoreRandom);

/** A game one month before the campaign starts; the next month starts it. */
function beforeCampaign() {
  const game = newGame();
  const s = game.state;
  s.mapEventTimer = 1e9;
  s.nextElectionAt = s.monthIndex + CONFIG.elections.campaignMonths + 1;
  for (const c of s.citizens) Object.assign(c, { happy: 80, envy: 0 });
  return game;
}

test('the campaign offers promises and waits for the choice', () => {
  const game = beforeCampaign();
  const s = game.state;
  let offer = null;
  game.on('campaign', (e) => (offer = e.promises));
  game.nextMonth();
  assert.ok(s.campaign);
  assert.ok(offer?.length >= 2, 'a few promises on offer');
  for (const p of offer) assert.ok(p.label && !/[{}]/.test(p.label), p.label);
  assert.ok(game.blocked, 'the game waits');
  const propaganda = s.propaganda;
  game.makePromises([0, 1, 2, 3]);
  assert.equal(s.promises.length, CONFIG.campaign.maxPromises, 'at most three');
  assert.equal(s.propaganda, propaganda + CONFIG.campaign.maxPromises * CONFIG.campaign.promiseBoost);
  assert.equal(game.blocked, false);
});

test('a tax promise breaks the moment the tax goes up', () => {
  const game = beforeCampaign();
  const s = game.state;
  game.nextMonth();
  game.makePromises([s.promiseOffer.findIndex((p) => p.kind === 'tax')]);
  s.term += 1; // the election was won: the promise is for this term now
  const affair = s.affair;
  setTaxRate(s, s.promises[0].target + 100);
  const news = checkPromises(s);
  assert.equal(news.length, 1);
  assert.equal(s.promises[0].status, 'broken');
  assert.equal(s.affair, affair + CONFIG.campaign.brokenAffair);
});

test('a project promise is judged at the next campaign', () => {
  for (const done of [true, false]) {
    const game = beforeCampaign();
    const s = game.state;
    game.nextMonth();
    const i = s.promiseOffer.findIndex((p) => p.kind === 'project');
    const id = s.promiseOffer[i].target;
    game.makePromises([i]);
    s.term += 1;
    if (done) s.projects = [...s.projects, { id, contractor: 'tender', left: 0, total: 1, stage: 2, phase: 'done', annexes: 0, rushes: 0 }];
    settlePromises(s);
    assert.equal(s.promises[0].status, done ? 'kept' : 'broken');
  }
});

test('the opponent goes after the weakest spot', () => {
  const s = newGame().state;
  s.budget = -10000;
  assert.equal(weakSpot(s).key, 'debt');
  s.budget = 10000;
  s.affair = 50;
  assert.equal(weakSpot(s).key, 'affair');
});

test('the TV debate comes the month before the vote, three questions in a row', () => {
  const game = beforeCampaign();
  const s = game.state;
  game.nextMonth();
  game.makePromises([]);
  const cards = debateCards(s);
  for (const id of cards) assert.ok(DILEMMAS.find((c) => c.id === id)?.debate, id);
  s.monthIndex = s.nextElectionAt - 1;
  assert.deepEqual([drawDilemma(s).id, drawDilemma(s).id, drawDilemma(s).id], cards);
});
