// Debt with interest and forced administration, districts with a character, story chains, building sites.

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, restoreRandom } from './helpers.js';
import { CONFIG } from '../src/config.js';
import { DISTRICTS, districtOf } from '../src/game/map.js';
import { DILEMMAS } from '../src/game/content/dilemmas.js';
import { DISTRICT_TRAITS } from '../src/game/content/districts.js';
import { PROJECTS } from '../src/game/content/projects.js';
import { SERVICE_TYPES } from '../src/ui/projectsPanel.js';
import { monthlyExpenses } from '../src/game/stats.js';
import { traitsOf, wantsMet, projectReactions } from '../src/game/districts.js';
import { applyMonthlyTax, setTaxRate } from '../src/game/taxes.js';
import { drawDilemma, resolveDilemma } from '../src/game/dilemmas.js';
import { tickProjects, projectState, projectDistrict, nightCost } from '../src/game/projects.js';
import { spawnMapEvent } from '../src/game/mapEvents.js';
import { EX_MAYOR } from '../src/game/content/stories.js';
import { applyStreetLife, graffitiCount } from '../src/game/streetLife.js';

afterEach(restoreRandom);

const byName = (name) => DISTRICTS.find((d) => d.name === name).id;

// --- Debt ----------------------------------------------------------------------------------------

test('a negative budget costs interest; a positive one does not', () => {
  const s = newGame().state;
  s.budget = 10000;
  assert.equal(monthlyExpenses(s).interest, 0);
  s.budget = -40000;
  assert.equal(monthlyExpenses(s).interest, Math.round(40000 * CONFIG.debt.interestRate));
});

test('deep debt for three months brings forced administration and early elections', () => {
  const game = newGame();
  const s = game.state;
  let election = null;
  game.on('election', (e) => (election = e));
  for (let m = 0; m < CONFIG.debt.months + 1 && !election; m++) {
    s.budget = -200000;
    game.nextMonth();
  }
  assert.ok(election, 'an election was held');
  assert.equal(election.early, 'debt');
  if (election.won) assert.equal(s.debtMonths, 0, 'a new term gives the city another chance');
});

test('the debt count starts over once the budget is back above the limit', () => {
  const game = newGame();
  const s = game.state;
  s.budget = -200000;
  game.nextMonth();
  assert.equal(s.debtMonths, 1);
  s.budget = 50000;
  game.nextMonth();
  assert.equal(s.debtMonths, 0);
});

// --- Districts -----------------------------------------------------------------------------------

test('every district has a character with a real service and real projects', () => {
  const ids = new Set(PROJECTS.map((p) => p.id));
  for (const d of DISTRICTS) {
    const t = DISTRICT_TRAITS[d.name];
    assert.ok(t, `${d.name} has traits`);
    assert.ok(SERVICE_TYPES.includes(t.wants), `${d.name} wants ${t.wants}`);
    for (const p of [...t.likes, ...t.dislikes]) assert.ok(ids.has(p), `${d.name}: ${p}`);
  }
});

test('the tax hurts more where people are touchier about it', () => {
  const s = newGame().state;
  setTaxRate(s, CONFIG.taxes.max);
  const moste = byName('Moste');
  const rozni = byName('Rožnik');
  for (const c of s.citizens) c.happy = 50;
  applyMonthlyTax(s);
  const loss = (d) => 50 - s.citizens.find((c) => c.home === d).happy;
  assert.ok(loss(moste) > loss(rozni), 'Moste feels it more than Rožnik');
});

test('building the service a district wants makes it extra happy once', () => {
  const game = newGame();
  const s = game.state;
  const d = byName('Dravlje');
  const want = traitsOf(d).wants;
  const b = CONFIG.buildings[want];
  assert.equal(wantsMet(s)[d], false);
  const people = s.citizens.filter((c) => c.home === d);
  for (const c of people) c.happy = 40;
  const res = game.buildService(want, d);
  assert.ok(res.ok, res.reason);
  assert.ok(res.wishNews, 'the district celebrates in the news');
  assert.equal(wantsMet(s)[d], true);
  for (const c of people) assert.equal(c.happy, 40 + b.homeHappy + b.allHappy + CONFIG.districts.wantBonus);
});

test('a finished project pleases its fans and angers its foes', () => {
  const s = newGame().state;
  for (const c of s.citizens) c.happy = 50;
  const news = projectReactions(s, PROJECTS.find((p) => p.id === 'bikes'));
  const trnovo = s.citizens.find((c) => c.home === byName('Trnovo'));
  const golovec = s.citizens.find((c) => c.home === byName('Golovec'));
  assert.equal(trnovo.happy, 50 + CONFIG.districts.likeBonus);
  assert.equal(golovec.happy, 50 - CONFIG.districts.likeBonus);
  assert.equal(news.length, 2);
});

// --- Story chains --------------------------------------------------------------------------------

test('every story step is reached from an earlier choice, and every next step exists', () => {
  // Site cards are queued by building sites (projects.js) and debate cards by the campaign, not by a choice.
  const chain = new Set(DILEMMAS.filter((c) => c.chain && !c.site && !c.debate).map((c) => c.id));
  const reached = new Set();
  for (const card of DILEMMAS) {
    for (const o of card.options) {
      if (!o.next) continue;
      assert.ok(chain.has(o.next.id), `${card.id} → ${o.next.id} is a chain card`);
      reached.add(o.next.id);
    }
  }
  for (const id of chain) assert.ok(reached.has(id), `${id} can be reached`);
});

test('a story goes on with the next step a few months later, and its opener comes only once', () => {
  const game = newGame();
  const s = game.state;
  const inst = { id: 'ferdo-office', ctx: { district: null, citizenId: null } };
  s.onceDone = ['ferdo-office'];
  resolveDilemma(s, inst, 1); // lock him out → his newspaper column
  assert.equal(s.storyQueue.length, 1);
  assert.notEqual(drawDilemma(s).id, 'ferdo-column', 'not yet');
  s.monthIndex += 2;
  assert.equal(drawDilemma(s).id, 'ferdo-column');
  assert.equal(s.storyQueue.length, 0);
  for (let i = 0; i < 200; i++) assert.notEqual(drawDilemma(s).id, 'ferdo-office');
});

test('a card for a named district happens there', () => {
  const s = newGame().state;
  s.usedDilemmas = DILEMMAS.filter((c) => c.id !== 'startup-factory').map((c) => c.id);
  const inst = drawDilemma(s);
  assert.equal(inst.id, 'startup-factory');
  assert.equal(inst.ctx.district, byName('Moste'));
});

// --- Building sites ------------------------------------------------------------------------------

/** A game with one project under way (and nothing else happening on the map). */
function building(id) {
  const game = newGame();
  const s = game.state;
  s.mapEventTimer = 1e9;
  s.budget = 1e6;
  assert.ok(game.startProject(id).ok);
  return game;
}

test('the tram works disturb every district along the line', () => {
  const game = building('tram');
  const s = game.state;
  const along = ['Center', 'Bežigrad', 'Vič'].map(byName);
  for (const c of s.citizens) c.happy = 50;
  Math.random = () => 0.99; // no delays, annexes or protests this month
  tickProjects(s);
  const tram = PROJECTS.find((p) => p.id === 'tram');
  for (const c of s.citizens) assert.equal(c.happy, along.includes(c.home) ? 50 + tram.during : 50, c.name);
});

test('random events never start a site protest or an opening on their own', () => {
  const s = newGame().state;
  for (let i = 0; i < 50; i++) {
    const ev = spawnMapEvent(s);
    assert.ok(!['siteProtest', 'opening'].includes(ev?.type));
    s.mapEvent = null;
  }
});

test('an ignored site protest stops the works for a month', () => {
  const game = building('kolizej');
  const s = game.state;
  const left = projectState(s, 'kolizej').left;
  assert.ok(game.startMapEvent('siteProtest', { project: 'kolizej' }));
  for (let i = 0; i < 100 && s.mapEvent; i++) game.tick(0.5);
  assert.equal(projectState(s, 'kolizej').left, left + CONFIG.projects.protestDelay);
});

test('a finished project brings a ribbon-cutting; without the mayor the old one cuts it', () => {
  for (const click of [true, false]) {
    const game = building('bikes');
    const s = game.state;
    projectState(s, 'bikes').left = 1;
    Math.random = () => 0.99;
    const news = [];
    game.on('news', (n) => news.push(n));
    game.nextMonth();
    assert.equal(s.mapEvent?.type, 'opening');
    assert.equal(s.mapEvent.project, 'bikes');
    const propaganda = s.propaganda;
    if (click) game.clickMapEvent();
    else for (let i = 0; i < 100 && s.mapEvent; i++) game.tick(0.5);
    // Missing the ribbon only loses the bonus.
    assert.ok(click ? s.propaganda > propaganda : s.propaganda === propaganda);
    assert.equal(news.some((n) => n.includes(EX_MAYOR)), !click);
  }
});

// --- Street life ---------------------------------------------------------------------------------

test('a promise to the cyclists comes back if the bike lanes are not started in time', () => {
  const game = newGame();
  const s = game.state;
  s.mapEventTimer = 1e9;
  assert.ok(game.startMapEvent('cyclists'));
  game.clickMapEvent();
  assert.equal(s.bikePromiseAt, s.monthIndex + CONFIG.streetLife.promiseMonths);
  const affair = s.affair;
  const news = [];
  game.on('news', (n) => news.push(n));
  s.monthIndex = s.bikePromiseAt;
  applyStreetLife(s);
  assert.equal(s.bikePromiseAt, null);
  assert.ok(s.affair > affair);
});

test('starting the bike lanes keeps the promise', () => {
  const game = building('bikes');
  const s = game.state;
  s.bikePromiseAt = s.monthIndex;
  const affair = s.affair;
  applyStreetLife(s);
  assert.equal(s.bikePromiseAt, null);
  assert.equal(s.affair, affair);
});

test('ignored graffiti stays on the wall, spoils the district and can be cleaned', () => {
  const game = newGame();
  const s = game.state;
  s.mapEventTimer = 1e9;
  const ev = game.startMapEvent('graffiti');
  assert.ok(ev?.wall);
  for (let i = 0; i < 100 && s.mapEvent; i++) game.tick(0.5);
  assert.equal(graffitiCount(s, ev.wall.d), 1);
  const people = s.citizens.filter((c) => c.home === ev.wall.d);
  for (const c of people) c.happy = 50;
  applyStreetLife(s);
  for (const c of people) assert.equal(c.happy, 50 - CONFIG.streetLife.graffitiGloom);
  const budget = s.budget;
  assert.ok(game.cleanGraffiti(ev.wall.d).ok);
  assert.equal(graffitiCount(s, ev.wall.d), 0);
  assert.equal(s.budget, budget - CONFIG.streetLife.cleanCost);
});

test('after a derby the fans are restless for a while', () => {
  const game = newGame();
  const s = game.state;
  s.budget = 1e6;
  assert.ok(game.useLever('contest').ok);
  assert.equal(s.fansRestless, CONFIG.streetLife.fansAfterDerby);
  game.nextMonth();
  assert.equal(s.fansRestless, CONFIG.streetLife.fansAfterDerby - 1);
});

// --- Shorter waits: stages, speed-ups, small projects --------------------------------------------

test('build times are shorter than the content says', () => {
  const s = building('tram').state;
  const tram = PROJECTS.find((p) => p.id === 'tram');
  assert.equal(projectState(s, 'tram').left, Math.round(tram.months * CONFIG.projects.timeScale));
});

test('a big site brings a problem card in its second stage and a topping-out party in its third', () => {
  const game = building('stozice');
  const s = game.state;
  Math.random = () => 0.99; // no delays, overruns or protests
  const seen = [];
  for (let i = 0; i < 20 && projectState(s, 'stozice').phase === 'building'; i++) {
    game.nextMonth();
    if (s.storyQueue.length) seen.push('card');
    if (s.mapEvent?.type === 'topping') seen.push('topping');
    s.storyQueue = [];
    s.mapEvent = null;
  }
  assert.ok(seen.includes('card'), 'a problem card was queued');
  assert.ok(seen.includes('topping'), 'a topping-out party started');
});

test('night shifts build faster but cost money and sleep', () => {
  const game = building('postaja');
  const s = game.state;
  Math.random = () => 0.99;
  const r = projectState(s, 'postaja');
  assert.ok(game.toggleNightShift('postaja').ok);
  const [left, budget] = [r.left, s.budget];
  const home = s.citizens.find((c) => c.home === projectDistrict(PROJECTS.find((p) => p.id === 'postaja')));
  home.happy = 50;
  tickProjects(s);
  assert.equal(r.left, left - 1 - CONFIG.projects.nightSpeed);
  assert.equal(s.budget, budget - nightCost(PROJECTS.find((p) => p.id === 'postaja')));
  assert.ok(Math.abs(home.happy - (50 + PROJECTS.find((p) => p.id === 'postaja').during + CONFIG.projects.nightGloom)) < 1e-9);
});

test('an overtime annex saves months, at most twice', () => {
  const game = building('tram');
  const s = game.state;
  const r = projectState(s, 'tram');
  const left = r.left;
  assert.ok(game.rushProject('tram').ok);
  assert.equal(r.left, left - CONFIG.projects.rushMonths);
  assert.ok(game.rushProject('tram').ok);
  assert.equal(game.rushProject('tram').ok, false);
});

test('a project opened just before the election counts twice', () => {
  for (const near of [true, false]) {
    const game = building('rog');
    const s = game.state;
    Math.random = () => 0.99;
    projectState(s, 'rog').left = 1;
    s.nextElectionAt = s.monthIndex + (near ? 3 : 30);
    const before = s.propaganda;
    tickProjects(s);
    const rog = PROJECTS.find((p) => p.id === 'rog');
    assert.equal(s.propaganda - before, rog.effect.propaganda * (near ? 1 + CONFIG.projects.electionBonus : 1));
  }
});

test('a small project gets a free plot in its district and opens quickly', () => {
  const game = building('playground');
  const s = game.state;
  const r = projectState(s, 'playground');
  assert.ok(r.tile);
  assert.equal(projectDistrict(PROJECTS.find((p) => p.id === 'playground')), districtOf(r.tile.x, r.tile.y));
  assert.ok(r.left <= 2);
  Math.random = () => 0.99;
  for (let i = 0; i < 3 && r.phase === 'building'; i++) game.nextMonth();
  assert.equal(r.phase, 'done');
});

test('⏩ runs only until something happens', () => {
  const game = newGame();
  const s = game.state;
  s.mapEventTimer = 1e9;
  game.setSpeed(8);
  game.startMapEvent('streetPaper');
  assert.equal(s.speed, 1);
});
