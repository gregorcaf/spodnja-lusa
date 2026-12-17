// Population. The city that is already there (urban tiles) has its real residents; what the
// mayor builds adds households. Households are what pays the tax: the existing city counts
// as a few large "households" (CONFIG.population.urbanPerHousehold residents each), so the
// numbers stay in the game's scale while the city shows its real size.
// Buildings still under scaffolding are empty.

import { CONFIG } from '../config.js';
import { W, H, idx, districtOf, DISTRICTS, urbanResidents } from './map.js';
import { roadNetwork, hasRoadAccess } from './roads.js';

/** Households a finished building of this type holds (0 = nobody lives there). */
export function householdsPer(type) {
  const p = CONFIG.population;
  return { house: 1, flats: p.flatsHouseholds, tower: p.towerHouseholds }[type] || 0;
}

function householdsOf(tile) {
  if (tile.build?.phase === 'construction') return 0;
  return householdsPer(tile.type);
}

/** Residents of the existing city (urban tiles), all districts together. */
let urbanTotal = null;
function urbanPopulation(state) {
  if (urbanTotal == null || urbanTotal.grid !== state.grid) {
    let n = 0;
    for (let i = 0; i < state.grid.length; i++) if (state.grid[i].type === 'urban') n += urbanResidents(i);
    urbanTotal = { grid: state.grid, n };
  }
  return urbanTotal.n;
}

/** Households in new buildings that are finished and reachable by road (nobody moves in otherwise). */
function builtHouseholds(state, network = roadNetwork(state)) {
  let n = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = state.grid[idx(x, y)];
      if (householdsPer(t.type)) n += hasRoadAccess(state, x, y, network) ? householdsOf(t) : 0;
    }
  }
  return n;
}

/** Tax-paying households: the existing city plus everything the mayor has built. */
export function households(state) {
  return Math.round(urbanPopulation(state) / CONFIG.population.urbanPerHousehold) + builtHouseholds(state);
}

/** Residents of the city. */
export function population(state) {
  return urbanPopulation(state) + builtHouseholds(state) * CONFIG.population.perHousehold;
}

/** Population the game starts with (used to decide how many extra walkers to show). */
export function startPopulation(state) {
  return urbanPopulation(state);
}

/** Residents per district (index = district id). */
export function districtPopulation(state) {
  const network = roadNetwork(state);
  const out = new Array(DISTRICTS.length).fill(0);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = districtOf(x, y);
      if (d < 0) continue;
      const i = idx(x, y);
      const t = state.grid[i];
      if (t.type === 'urban') out[d] += urbanResidents(i);
      else if (householdsPer(t.type) && hasRoadAccess(state, x, y, network)) out[d] += householdsOf(t) * CONFIG.population.perHousehold;
    }
  }
  return out;
}
