// The city's big projects: started from the projects panel on a real plot or street, built over
// months (with the usual delays and annexes), and finished with an effect on the districts.
// District services (kindergartens, clinics …) are placed by the game on a free plot of the chosen
// district (placeService), so the mayor picks a district, not a tile.
//
// state.projects = [{ id, contractor, left (months), phase: 'building' | 'done', annexes }]

import { PROJECTS, CONTRACTORS, PROJECT_NEWS } from './content/projects.js';
import { DISTRICTS, W, H, idx, districtOf, siteById, BUILDABLE, SITES } from './map.js';
import { applyDistrictEffect } from './envy.js';
import { clampCitizen } from './citizens.js';
import { roadNetwork, hasRoadAccess } from './roads.js';
import { performAction } from './building.js';
import { clamp, fillTemplate, formatEuro, capitalize, randInt } from './util.js';

export function projectById(id) {
  return PROJECTS.find((p) => p.id === id) || null;
}

/** The district a project belongs to (the site's district, or the one named for a street). */
export function projectDistrict(p) {
  if (p.kind === 'site') {
    const s = siteById(p.site);
    return s ? districtOf(Math.floor(s.cx), Math.floor(s.cy)) : -1;
  }
  return DISTRICTS.find((d) => d.name === p.district)?.id ?? -1;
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
  state.budget -= check.cost;
  // The cousin's firm: a share of the money finds its way back to the mayor.
  state.secret += Math.round(p.cost * c.secretShare);
  state.affair = clamp(state.affair + c.affair);
  state.projects = [...(state.projects || []), { id, contractor, left: p.months, phase: 'building', annexes: 0 }];
  const d = DISTRICTS[projectDistrict(p)];
  const news = fillTemplate(PROJECT_NEWS.start, { Loc: d ? capitalize(d.loc) : 'V mestu', name: p.name, who: c.name, months: p.months });
  return { ok: true, news };
}

/** One month on every building site. Returns { news, finished: [ids] }. */
export function tickProjects(state) {
  const news = [];
  const finished = [];
  for (const r of state.projects || []) {
    if (r.phase !== 'building') continue;
    const p = projectById(r.id);
    const c = CONTRACTORS[r.contractor];
    const district = projectDistrict(p);
    // A building site next door: dust, noise, detours.
    for (const cit of state.citizens) {
      if (cit.home === district) {
        cit.happy += p.during;
        clampCitizen(cit);
      }
    }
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
    r.left -= 1;
    if (r.left > 0) continue;
    r.phase = 'done';
    finished.push(r.id);
    applyDistrictEffect(state, district, { homeHappy: p.effect.homeHappy, envyElse: p.effect.envyElse, allHappy: p.effect.allHappy }, null);
    state.propaganda += p.effect.propaganda || 0;
    state.stats.built += 1;
    news.push(p.done);
  }
  return { news, finished };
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
  const res = performAction(state, type, spot.x, spot.y);
  if (res.ok) state.grid[idx(spot.x, spot.y)].service = true;
  return { ...res, x: spot.x, y: spot.y };
}


