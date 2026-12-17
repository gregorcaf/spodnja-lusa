// Public buildings with their own rules: clinic, police, shop, bike-share and tourist apartments.
// A building only "works" once its scaffolding is gone and (where needed) a road reaches it.

import { CONFIG } from '../config.js';
import { W, H, idx, districtOf, DISTRICTS } from './map.js';
import { NEEDS_ROAD, roadNetwork, hasRoadAccess } from './roads.js';
import { clampCitizen } from './citizens.js';
import { SERVICE_NEWS } from './texts.js';
import { fillTemplate, capitalize } from './util.js';

/** Working buildings of a type: [{ x, y, district }]. */
export function working(state, type, network = null) {
  const out = [];
  const needsRoad = NEEDS_ROAD.has(type);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = state.grid[idx(x, y)];
      if (t.type !== type || t.build) continue;
      if (needsRoad) {
        network ??= roadNetwork(state);
        if (!hasRoadAccess(state, x, y, network)) continue;
      }
      out.push({ x, y, district: districtOf(x, y) });
    }
  }
  return out;
}

/** Districts protected from riot fires by a working police station. */
export function policeDistricts(state) {
  return new Set(working(state, 'police').map((p) => p.district));
}

/** Share of protest vandalism that still has to be paid (police keeps an eye on things). */
export function vandalismShare(state) {
  return working(state, 'police').length ? CONFIG.services.policeVandalismShare : 1;
}

/**
 * Monthly effects of the public buildings.
 * Returns news lines for the month report.
 */
export function applyMonthlyServices(state) {
  const s = CONFIG.services;
  const news = [];
  const network = roadNetwork(state);

  // A working clinic keeps everyone a little healthier and happier (one is enough).
  const clinic = working(state, 'clinic', network).length > 0;
  // A shop in your own district: no need to drive to town.
  const shopDistricts = new Set(working(state, 'shop', network).map((p) => p.district));
  // Bikes for the district; tourists' suitcases rattle past the neighbours every morning.
  const bikeDistricts = new Set(working(state, 'bikes', network).map((p) => p.district));
  const apartments = working(state, 'apartments', network);
  for (const c of state.citizens) {
    if (clinic) c.happy += s.clinicMonthlyHappy;
    if (shopDistricts.has(c.home)) c.happy += s.shopMonthlyHappy;
    if (bikeDistricts.has(c.home)) c.happy += s.bikesMonthlyHappy;
    c.envy += apartments.filter((a) => a.district === c.home).length * s.apartmentsMonthlyEnvy;
    clampCitizen(c);
  }
  return news;
}

/** News when the police stopped a riot fire in a district. */
export function policeSavedNews(district) {
  const d = DISTRICTS[district];
  return fillTemplate(SERVICE_NEWS.policeSaved, { loc: d.loc, Loc: capitalize(d.loc) });
}
