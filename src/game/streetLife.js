// Street life between the big projects: the cyclists' promise, the Dragons' graffiti that stays on the
// walls until the city cleans it, and fans who are restless after a derby (events in mapEvents.js).
//
// state.bikePromiseAt  monthIndex by which the bike lanes must be started (or null)
// state.graffiti       [{ x, y, d }] tagged walls, d = district
// state.fansRestless   months in which the Dragons tag the city more often (after a derby)

import { CONFIG } from '../config.js';
import { DISTRICTS, W, H, idx, districtOf, inBounds, isWalkable } from './map.js';
import { clampCitizen } from './citizens.js';
import { STREET_NEWS } from './texts.js';
import { capitalize, fillTemplate, formatEuro, pick } from './util.js';

const cfg = () => CONFIG.streetLife;

/** Has the mayor at least started the bike lanes? */
export function bikesStarted(state) {
  return (state.projects || []).some((r) => r.id === 'bikes');
}

/** Promise made to the cyclists: the lanes must be under way within a few months. */
export function promiseBikeLanes(state) {
  if (bikesStarted(state) || state.bikePromiseAt != null) return;
  state.bikePromiseAt = state.monthIndex + cfg().promiseMonths;
}

/** Tagged walls per district id. */
export function graffitiCount(state, district) {
  return (state.graffiti || []).filter((g) => g.d === district).length;
}

/** A city wall next to a street in `district` (or anywhere) that isn't tagged yet, or null. */
export function freeWall(state, district = null) {
  const tagged = new Set((state.graffiti || []).map((g) => idx(g.x, g.y)));
  const walls = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (state.grid[idx(x, y)].type !== 'urban' || tagged.has(idx(x, y))) continue;
      const d = districtOf(x, y);
      if (d < 0 || (district != null && d !== district)) continue;
      const street = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inBounds(x + dx, y + dy) && isWalkable(state.grid[idx(x + dx, y + dy)].type));
      if (street) walls.push({ x, y, d });
    }
  }
  return walls.length ? pick(walls) : null;
}

/** The Dragons leave their mark: the wall stays tagged until the city cleans it. */
export function tagWall(state, wall) {
  if (!wall || (state.graffiti || []).length >= cfg().maxGraffiti) return;
  state.graffiti = [...(state.graffiti || []), { x: wall.x, y: wall.y, d: wall.d }];
}

export function cleanCost(state, district) {
  return graffitiCount(state, district) * cfg().cleanCost;
}

/** Cleans every tagged wall in a district. Returns { ok, reason, news, tiles }. */
export function cleanGraffiti(state, district) {
  const n = graffitiCount(state, district);
  if (!n) return { ok: false, reason: 'Tu ni grafitov. Še.' };
  const cost = cleanCost(state, district);
  if (state.budget < cost) return { ok: false, reason: 'Za čistilce ni denarja.' };
  state.budget -= cost;
  const tiles = state.graffiti.filter((g) => g.d === district).map(({ x, y }) => ({ x, y }));
  state.graffiti = state.graffiti.filter((g) => g.d !== district);
  for (const c of state.citizens) {
    if (c.home !== district) continue;
    c.happy += cfg().cleanHappy;
    clampCitizen(c);
  }
  const d = DISTRICTS[district];
  return { ok: true, tiles, news: fillTemplate(pick(STREET_NEWS.cleaned), { Loc: capitalize(d.loc), n, cost: formatEuro(cost) }) };
}

/** Monthly: tags spoil the mood, restless fans calm down, and a broken promise to the cyclists comes due. */
export function applyStreetLife(state) {
  const c = cfg();
  const news = [];
  const counts = DISTRICTS.map((d) => graffitiCount(state, d.id));
  for (const cit of state.citizens) {
    if (!counts[cit.home]) continue;
    cit.happy -= Math.min(c.graffitiMaxGloom, counts[cit.home] * c.graffitiGloom);
    clampCitizen(cit);
  }
  if (state.fansRestless > 0) state.fansRestless -= 1;

  if (state.bikePromiseAt != null) {
    if (bikesStarted(state)) {
      state.bikePromiseAt = null;
    } else if (state.monthIndex >= state.bikePromiseAt) {
      state.bikePromiseAt = null;
      state.affair = Math.min(100, state.affair + c.brokenAffair);
      for (const cit of state.citizens) {
        cit.happy += c.brokenHappy;
        clampCitizen(cit);
      }
      news.push(pick(STREET_NEWS.brokenPromise));
    }
  }
  return news;
}
