// Balance check with bot players: plays whole games without the browser and prints how they went.
//
//   node scripts/balance-sim.mjs                      # 6 seeds × 3 players, two terms (96 months)
//   node scripts/balance-sim.mjs --seeds 10 --months 48 --players active,weak
//   node scripts/balance-sim.mjs --tune '{"economy.baseIncome":12000,"month.envyDrift":1.2}'
//   node scripts/balance-sim.mjs --players weak --seeds 4 --months 24 --trace 1   # month by month
//
// Players:
//   passive  answers the cards at random and does nothing else
//   weak     builds one project at a time, clicks a quarter of the map events, makes one promise
//   active   builds up to two projects, clicks half of the events, buys districts their wished service,
//            makes two promises and answers the TV debate honestly
//
// What to look for: an active mayor should keep the city most of the time, a weak one should struggle,
// and a passive one should face riots within about two years.

import { Game } from '../src/game/game.js';
import { CONFIG, resetConfig } from '../src/config.js';
import { PROJECTS } from '../src/game/content/projects.js';
import { checkProject } from '../src/game/projects.js';
import { supportShare } from '../src/game/stats.js';
import { wantsMet, traitsOf } from '../src/game/districts.js';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((out, a, i, all) => (a.startsWith('--') ? [...out, [a.slice(2), all[i + 1]]] : out), []),
);
const SEEDS = Number(args.seeds || 6);
const MONTHS = Number(args.months || 96);
const PLAYERS = (args.players || 'passive,weak,active').split(',');
const TUNE = args.tune ? JSON.parse(args.tune) : {};

const BOTS = {
  passive: { click: 0, projects: 0, services: false, promises: 0 },
  weak: { click: 0.25, projects: 1, services: false, promises: 1 },
  active: { click: 0.5, projects: 2, services: true, promises: 2 },
};

/** Repeatable randomness per game. */
function seedRandom(seed) {
  let a = seed * 7919;
  Math.random = () => {
    a = (a * 16807) % 2147483647;
    return (a - 1) / 2147483646;
  };
}

function play(kind, seed) {
  resetConfig();
  for (const [key, value] of Object.entries(TUNE)) {
    const [group, name] = key.split('.');
    CONFIG[group][name] = value;
  }
  seedRandom(seed);
  const bot = BOTS[kind];
  const game = new Game();
  const s = game.state;
  s.budget = CONFIG.economy.startBudget; // in case the start budget was tuned
  const out = { protest: null, riot: null, firstBig: null, elections: [], over: false };

  game.on('dilemma', (card) => {
    // The debate: honest; any other card: at random.
    const debate = card.title.startsWith('TV soočenje');
    game.chooseDilemma(debate && kind === 'active' ? 0 : Math.floor(Math.random() * card.options.length));
  });
  game.on('campaign', (e) => {
    if (!e.promises) return;
    // Prefer promises the bot can keep: the project it's building, then the tax.
    const order = e.promises.map((p, i) => ({ p, i })).sort((a, b) => (a.p.kind === 'project' ? -1 : 0) - (b.p.kind === 'project' ? -1 : 0));
    game.makePromises(order.slice(0, bot.promises).map((o) => o.i));
  });
  game.on('election', (e) => {
    out.elections.push({ month: s.monthIndex, won: e.won, share: Math.round((100 * e.mayor) / Math.max(1, e.mayor + e.opponent)), early: e.early || false });
    if (e.won) game.acknowledgeElection();
    else {
      game.acceptDefeat();
      out.over = true;
    }
  });
  let seen = null;
  game.on('mapevent', (e) => {
    if (e.phase !== 'start' || s.mapEvent?.uid === seen) return;
    seen = s.mapEvent?.uid;
    if (Math.random() < bot.click) game.clickMapEvent();
  });

  let last = -1;
  while (s.monthIndex < MONTHS && !s.over) {
    game.tick(CONFIG.time.secondsPerMonth / 40);
    if (s.monthIndex === last) continue;
    last = s.monthIndex;
    if (args.trace) {
      const avg = (f) => Math.round(s.citizens.reduce((n, c) => n + f(c), 0) / s.citizens.length);
      console.log(`    m${s.monthIndex} €${Math.round(s.budget / 1000)}K happy ${avg((c) => c.happy)} envy ${avg((c) => c.envy)} affair ${Math.round(s.affair)} propaganda ${Math.round(s.propaganda)} ${s.unrest} support ${Math.round(supportShare(s) * 100)}%`);
    }
    if (s.unrest !== 'calm' && out.protest == null) out.protest = s.monthIndex;
    if (s.unrest === 'riot' && out.riot == null) out.riot = s.monthIndex;
    const big = (r) => r.phase === 'done' && PROJECTS.find((p) => p.id === r.id).kind !== 'small';
    if (out.firstBig == null && s.projects.some(big)) out.firstBig = s.monthIndex;

    if (!bot.projects) continue;
    // A big project when affordable (keeping a reserve), quick ones in between.
    const ok = PROJECTS.filter((p) => checkProject(s, p.id).ok && s.budget - p.cost > 20000);
    const pickProject = ok.filter((p) => p.kind !== 'small').sort((a, b) => a.cost - b.cost)[0] || ok.sort((a, b) => a.cost - b.cost)[0];
    if (pickProject && s.projects.filter((r) => r.phase === 'building').length < bot.projects) game.startProject(pickProject.id, 'tender');
    if (bot.services && s.budget > 110000) {
      const met = wantsMet(s);
      const d = met.findIndex((has, i) => !has && traitsOf(i).wants);
      if (d >= 0) game.buildService(traitsOf(d).wants, d);
    }
  }
  out.bigDone = s.projects.filter((r) => r.phase === 'done' && PROJECTS.find((p) => p.id === r.id).kind !== 'small').length;
  out.months = s.monthIndex;
  out.support = Math.round(supportShare(s) * 100);
  out.budget = Math.round(s.budget / 1000);
  return out;
}

const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : '–');
const fmt = (v) => (v == null ? '–' : v);

if (Object.keys(TUNE).length) console.log('tuned:', TUNE);
console.log(`${SEEDS} seeds × ${MONTHS} months\n`);
for (const kind of PLAYERS) {
  const games = Array.from({ length: SEEDS }, (_, i) => play(kind, i + 1));
  console.log(`== ${kind}`);
  for (const [i, g] of games.entries()) {
    const votes = g.elections.map((e) => `${e.won ? 'W' : 'L'}${e.share}%${e.early ? '!' : ''}`).join(' ') || '–';
    console.log(`  seed ${i + 1}: protest@${fmt(g.protest)} riot@${fmt(g.riot)} firstBig@${fmt(g.firstBig)} big=${g.bigDone} votes=[${votes}] end=m${g.months}${g.over ? ' OVER' : ''} support=${g.support}% €${g.budget}K`);
  }
  const elections = games.flatMap((g) => g.elections);
  const wins = elections.filter((e) => e.won).length;
  console.log(
    `  → survived ${games.filter((g) => !g.over).length}/${SEEDS} · elections won ${wins}/${elections.length} (avg ${avg(elections.map((e) => e.share))}%) · first riot avg m${avg(games.map((g) => g.riot).filter((m) => m != null))} · big projects avg ${avg(games.map((g) => g.bigDone))}\n`,
  );
}
