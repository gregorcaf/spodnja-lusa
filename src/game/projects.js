// The city's big projects: started from the projects panel on a real plot or street, built over
// months (with the usual delays and annexes), and finished with an effect on the districts.
// District services (kindergartens, clinics …) are placed by the game on a free plot of the chosen
// district (placeService), so the mayor picks a district, not a tile.
//
// Every site goes through three stages (dig, build, topping-out); the game turns a stage change into a
// problem card or a topping-out party. The mayor can hurry a site with night shifts or an overtime annex,
// and a project that opens just before the election counts twice.
//
// state.projects = [{ id, contractor, left (months, may be fractional), total, stage 0–2, phase: 'building' | 'done',
//                     annexes, rushes, night, tile? (small projects) }]

import { CONFIG } from '../config.js';
import { PROJECTS, CONTRACTORS, PROJECT_NEWS } from './content/projects.js';
import { DISTRICTS, W, H, idx, districtOf, siteById, BUILDABLE, SITES } from './map.js';
import { applyDistrictEffect } from './envy.js';
import { clampCitizen } from './citizens.js';
import { roadNetwork, hasRoadAccess } from './roads.js';
import { performAction } from './building.js';
import { projectReactions, wishBefore, projectFans } from './districts.js';
import { SITE_CARDS } from './content/cityDilemmas.js';
import { clamp, fillTemplate, formatEuro, capitalize, randInt } from './util.js';

export function projectById(id) {
  return PROJECTS.find((p) => p.id === id) || null;
}

/** How long a project takes to build (the content's months, shortened by CONFIG.projects.timeScale). */
export function buildMonths(p) {
  return Math.max(1, Math.round(p.months * CONFIG.projects.timeScale));
}

/** Months left, as the player sees them. */
export function monthsLeft(r) {
  return Math.max(1, Math.ceil(r.left));
}

/** 0..1: how far the site is. */
export function projectProgress(r) {
  if (r.phase === 'done') return 1;
  const total = r.total || r.left;
  return Math.max(0, Math.min(1, 1 - r.left / total));
}

/** Months before the election in which an opening counts twice (0 when it's too early). */
export function electionBonusActive(state) {
  const left = state.nextElectionAt - state.monthIndex;
  return left >= 0 && left <= CONFIG.projects.electionWindow;
}

/** The district a project belongs to (the site's district, or the one named for a street). */
export function projectDistrict(p) {
  if (p.kind === 'site') {
    const s = siteById(p.site);
    return s ? districtOf(Math.floor(s.cx), Math.floor(s.cy)) : -1;
  }
  return DISTRICTS.find((d) => d.name === p.district)?.id ?? -1;
}

/** Every district the works disturb: the project's own plus the ones its street runs through. */
export function projectDistricts(p) {
  const others = (p.affects || []).map((name) => DISTRICTS.find((d) => d.name === name)?.id).filter((id) => id != null);
  return [projectDistrict(p), ...others];
}

/**
 * Where the project stands on the map: the site's middle, a small project's plot (once started), or the
 * district's centre (streets, small projects not started yet). Continuous tile coordinates.
 */
export function projectPoint(p, r = null) {
  if (p.kind === 'site') {
    const s = siteById(p.site);
    if (s) return { x: s.cx, y: s.cy };
  }
  if (r?.tile) return { x: r.tile.x + 0.5, y: r.tile.y + 0.5 };
  const c = DISTRICTS[projectDistrict(p)]?.center;
  return c ? { x: c.x + 0.5, y: c.y + 0.5 } : null;
}

export function projectState(state, id) {
  return (state.projects || []).find((r) => r.id === id) || null;
}

/** Can the project be started? { ok, reason, cost } */
export function checkProject(state, id, contractor = 'tender') {
  const p = projectById(id);
  const c = CONTRACTORS[contractor];
  if (!p || !c) return { ok: false, reason: '' };
  if (projectState(state, id)) return { ok: false, reason: 'Ta projekt že teče ali je končan.' };
  const cost = Math.round(p.cost * c.costFactor);
  if (state.budget < cost) return { ok: false, reason: 'Za to ni denarja. Morda po naslednjih volitvah.', cost };
  return { ok: true, reason: '', cost };
}

/** Starts a project with a contractor. Returns { ok, reason, news }. */
export function startProject(state, id, contractor = 'tender') {
  const check = checkProject(state, id, contractor);
  if (!check.ok) return check;
  const p = projectById(id);
  const c = CONTRACTORS[contractor];
  // A small project needs a free plot in its district.
  let tile = null;
  if (p.kind === 'small') {
    const spot = serviceSpot(state, projectDistrict(p));
    if (!spot) return { ok: false, reason: 'V tej četrti ni prostega zemljišča ob cesti.' };
    tile = { x: spot.x, y: spot.y };
  }
  state.budget -= check.cost;
  // The cousin's firm: a share of the money finds its way back to the mayor.
  state.secret += Math.round(p.cost * c.secretShare);
  state.affair = clamp(state.affair + c.affair);
  const months = buildMonths(p);
  const r = { id, contractor, left: months, total: months, stage: 0, phase: 'building', annexes: 0, rushes: 0, night: false };
  if (tile) r.tile = tile;
  state.projects = [...(state.projects || []), r];
  const d = DISTRICTS[projectDistrict(p)];
  const news = fillTemplate(PROJECT_NEWS.start, { Loc: d ? capitalize(d.loc) : 'V mestu', name: p.name, who: c.name, months });
  return { ok: true, news };
}

/** Can the site be hurried with an overtime annex? { ok, reason, cost, months } */
export function checkRush(state, id) {
  const r = projectState(state, id);
  const cfg = CONFIG.projects;
  if (r?.phase !== 'building') return { ok: false, reason: 'Ta projekt se ne gradi.' };
  const cost = Math.round(projectById(id).cost * cfg.rushCostShare);
  if (r.rushes >= cfg.maxRushes) return { ok: false, reason: 'Aneksov je dovolj. Še en in bo projekt dražji od Stožic.', cost };
  if (r.left <= 1) return { ok: false, reason: 'Gradbišče je že skoraj končano.', cost };
  if (state.budget < cost) return { ok: false, reason: 'Za nadure ni denarja.', cost };
  return { ok: true, cost, months: Math.min(cfg.rushMonths, Math.floor(r.left - 0.5)) };
}

/** Overtime annex: pay a share of the price, finish a couple of months sooner. Returns { ok, reason, news }. */
export function rushProject(state, id) {
  const check = checkRush(state, id);
  if (!check.ok) return check;
  const r = projectState(state, id);
  const p = projectById(id);
  const c = CONTRACTORS[r.contractor];
  state.budget -= check.cost;
  r.left -= check.months;
  r.rushes += 1;
  r.annexes += 1;
  // An annex for the cousin is an annex for the secret account too.
  state.secret += Math.round(check.cost * c.secretShare);
  state.affair = clamp(state.affair + (c.affair ? CONFIG.projects.rushAffairCousin : CONFIG.projects.rushAffair));
  return { ok: true, news: fillTemplate(PROJECT_NEWS.rush, { name: p.name, cost: formatEuro(check.cost), n: check.months }) };
}

/** Night shifts on or off: faster, but the neighbours don't sleep and the overtime costs. Returns { ok, news }. */
export function toggleNightShift(state, id) {
  const r = projectState(state, id);
  if (r?.phase !== 'building') return { ok: false, reason: 'Ta projekt se ne gradi.' };
  r.night = !r.night;
  return { ok: true, news: fillTemplate(r.night ? PROJECT_NEWS.nightOn : PROJECT_NEWS.nightOff, { name: projectById(id).name }) };
}

/** Monthly cost of night shifts on a project. */
export function nightCost(p) {
  return Math.round(p.cost * CONFIG.projects.nightCostShare);
}

/**
 * One month on every building site. Returns { news, finished: [ids], stages: [{ id, stage }] } —
 * a site that reaches stage 1 gets a problem card, stage 2 a topping-out party (Game.nextMonth).
 */
export function tickProjects(state) {
  const cfg = CONFIG.projects;
  const news = [];
  const finished = [];
  const stages = [];
  for (const r of state.projects || []) {
    if (r.phase !== 'building') continue;
    const p = projectById(r.id);
    const c = CONTRACTORS[r.contractor];
    const district = projectDistrict(p);
    // A building site next door: dust, noise, detours (along the whole street for street projects).
    const disturbed = projectDistricts(p);
    for (const cit of state.citizens) {
      if (disturbed.includes(cit.home)) {
        cit.happy += p.during + (r.night ? cfg.nightGloom : 0); // night shifts: nobody sleeps
        clampCitizen(cit);
      }
    }
    if (r.night) state.budget -= nightCost(p);
    if (Math.random() < c.overrunChance) {
      const extra = Math.round(p.cost * 0.15);
      state.budget -= extra;
      r.annexes += 1;
      news.push(fillTemplate(PROJECT_NEWS.overrun, { name: p.name, cost: formatEuro(extra), k: r.annexes }));
    }
    if (Math.random() < c.delayChance) {
      const n = randInt(1, 3);
      r.left += n;
      news.push(fillTemplate(PROJECT_NEWS.delay, { name: p.name, n }));
      continue;
    }
    r.left -= 1 + (r.night ? cfg.nightSpeed : 0);
    // A new stage on a big site: something happens there (small projects are too quick for that).
    const stage = Math.min(2, Math.floor(projectProgress(r) * 3));
    if (p.kind !== 'small' && r.left > 0 && stage > (r.stage || 0)) {
      r.stage = stage;
      stages.push({ id: r.id, stage });
    }
    if (r.left > 0) continue;
    r.phase = 'done';
    r.left = 0;
    r.night = false;
    finished.push(r.id);
    applyDistrictEffect(state, district, { homeHappy: p.effect.homeHappy, envyElse: p.effect.envyElse, allHappy: p.effect.allHappy }, null);
    state.propaganda += p.effect.propaganda || 0;
    // Opened just before the election: the voters remember it twice.
    if (electionBonusActive(state)) {
      state.propaganda += (p.effect.propaganda || 0) * cfg.electionBonus;
      news.push(fillTemplate(PROJECT_NEWS.election, { name: p.name }));
    }
    state.stats.built += 1;
    news.push(p.done);
    // Some districts wanted this one, others will hang banners from their balconies.
    news.push(...projectReactions(state, p));
  }
  return { news, finished, stages };
}

/** A problem card for a site that reached its second stage. */
export function siteCardFor(state) {
  return SITE_CARDS[Math.floor(Math.random() * SITE_CARDS.length)];
}

/** Map pins for every project that isn't finished: { id, icon, name, x, y, left (null if not started) }. */
export function projectPins(state) {
  const pins = [];
  for (const p of PROJECTS) {
    const r = projectState(state, p.id);
    if (r?.phase === 'done') continue;
    // Small projects not started yet have no plot – no pin either (they'd crowd the district centres).
    if (p.kind === 'small' && !r) continue;
    const at = projectPoint(p, r);
    if (at) pins.push({ id: p.id, icon: p.icon, name: p.name, x: at.x - 0.5, y: at.y - 0.5, left: r ? monthsLeft(r) : null, progress: r ? projectProgress(r) : 0, night: !!r?.night });
  }
  return pins;
}

/** A building site where the neighbours may protest this month (id), or null. Foes make it likelier. */
export function rollSiteProtest(state) {
  const building = (state.projects || []).filter((r) => r.phase === 'building' && projectById(r.id).kind !== 'small');
  if (!building.length) return null;
  const r = building[Math.floor(Math.random() * building.length)];
  const cfg = CONFIG.projects;
  const chance = cfg.protestChance * (1 + cfg.protestPerFoe * projectFans(r.id).dislikes.length);
  return Math.random() < chance ? r.id : null;
}

/** Monthly money from finished projects: { income, upkeep } (both positive numbers). */
export function projectsMonthly(state) {
  let income = 0;
  let upkeep = 0;
  for (const r of state.projects || []) {
    if (r.phase !== 'done') continue;
    const m = projectById(r.id)?.monthly || 0;
    if (m > 0) income += m;
    else upkeep -= m;
  }
  return { income, upkeep };
}

/** A free plot by a road in the district, nearest to its middle (or null). */
export function serviceSpot(state, district) {
  const d = DISTRICTS[district];
  if (!d) return null;
  const network = roadNetwork(state);
  let best = null;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (districtOf(x, y) !== district || !BUILDABLE.has(state.grid[idx(x, y)].type)) continue;
      // The big projects' plots stay free for them.
      if (SITES.some((t) => Math.abs(x + 0.5 - t.cx) <= t.w / 2 + 0.5 && Math.abs(y + 0.5 - t.cy) <= t.h / 2 + 0.5)) continue;
      // … and so do the plots of small projects.
      if ((state.projects || []).some((r) => r.tile?.x === x && r.tile?.y === y)) continue;
      if (!hasRoadAccess(state, x, y, network)) continue;
      // Open land away from the existing blocks and landmarks (squares in the old town are
      // free tiles too, but nobody wants a kindergarten on Prešernov trg).
      let crowd = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const t = state.grid[idx(x + dx, y + dy)]?.type;
          if (t === 'urban' || t === 'landmark' || t === 'water') crowd += 1;
        }
      }
      const dist = Math.hypot(x - d.center.x, y - d.center.y) + crowd * 4;
      if (!best || dist < best.dist) best = { x, y, dist };
    }
  }
  return best;
}

/** Builds a district service (kindergarten, clinic …) on a free plot of the district. */
export function placeService(state, type, district) {
  const spot = serviceSpot(state, district);
  if (!spot) return { ok: false, reason: 'V tej četrti ni več prostega zemljišča ob cesti.' };
  const wish = wishBefore(state, type, district);
  const res = performAction(state, type, spot.x, spot.y);
  if (!res.ok) return res;
  state.grid[idx(spot.x, spot.y)].service = true;
  return { ...res, x: spot.x, y: spot.y, wishNews: wish() };
}


