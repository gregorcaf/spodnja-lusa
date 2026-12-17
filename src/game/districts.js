// Districts with a character: each wants one service, likes or hates some of the big projects,
// and feels the tax and envy more or less than the others (content/districts.js).

import { CONFIG } from '../config.js';
import { DISTRICT_TRAITS, DISTRICT_NEWS } from './content/districts.js';
import { DISTRICTS, W, H, idx, districtOf } from './map.js';
import { clampCitizen } from './citizens.js';
import { TOOL_INFO } from './texts.js';
import { capitalize, fillTemplate, pick } from './util.js';

const NEUTRAL = { motto: '', wants: null, likes: [], dislikes: [], tax: 1, envy: 1 };

/** The character of a district (by id). */
export function traitsOf(district) {
  return DISTRICT_TRAITS[DISTRICTS[district]?.name] || NEUTRAL;
}

/** »🧸 Vrtec« for a service type. */
export function serviceLabel(type) {
  const info = TOOL_INFO[type];
  return info ? `${info.icon} ${info.name}` : type;
}

/** For every district id: does it already have the service it wants? (one pass over the grid) */
export function wantsMet(state) {
  const met = DISTRICTS.map(() => false);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = districtOf(x, y);
      if (d >= 0 && !met[d] && state.grid[idx(x, y)].type === traitsOf(d).wants) met[d] = true;
    }
  }
  return met;
}

function forDistrict(state, district, fn) {
  for (const c of state.citizens) {
    if (c.home !== district) continue;
    fn(c);
    clampCitizen(c);
  }
}

function fillNews(text, district, what) {
  const d = DISTRICTS[district];
  return fillTemplate(text, { Loc: capitalize(d.loc), loc: d.loc, district: d.name, name: what, what });
}

/** Monthly: districts that have what they want are a bit happier; one that doesn't may complain. Returns news. */
export function applyDistrictMoods(state) {
  const met = wantsMet(state);
  const waiting = [];
  met.forEach((ok, d) => {
    if (ok) forDistrict(state, d, (c) => (c.happy += CONFIG.districts.wantMet));
    else if (traitsOf(d).wants) waiting.push(d);
  });
  if (!waiting.length || Math.random() >= CONFIG.districts.nagChance) return [];
  const d = pick(waiting);
  return [fillNews(pick(DISTRICT_NEWS.nag), d, serviceLabel(traitsOf(d).wants))];
}

/** A big project is finished: districts that like it cheer, those that hate it grumble. Returns news. */
export function projectReactions(state, project) {
  const news = [];
  const bonus = CONFIG.districts.likeBonus;
  for (const d of DISTRICTS) {
    const t = traitsOf(d.id);
    const sign = t.likes.includes(project.id) ? 1 : t.dislikes.includes(project.id) ? -1 : 0;
    if (!sign) continue;
    forDistrict(state, d.id, (c) => (c.happy += sign * bonus));
    news.push({ d: d.id, sign });
  }
  // One headline each way is enough.
  const pickOne = (sign) => {
    const hit = news.filter((n) => n.sign === sign);
    return hit.length ? [fillNews(sign > 0 ? DISTRICT_NEWS.liked : DISTRICT_NEWS.disliked, pick(hit).d, project.name)] : [];
  };
  return [...pickOne(1), ...pickOne(-1)];
}

/** Called before a service is built: the district finally gets what it wanted? Returns a function to call after. */
export function wishBefore(state, type, district) {
  const first = traitsOf(district).wants === type && !wantsMet(state)[district];
  return () => {
    if (!first) return null;
    forDistrict(state, district, (c) => (c.happy += CONFIG.districts.wantBonus));
    return fillNews(DISTRICT_NEWS.wish, district, serviceLabel(type));
  };
}

/** How the projects panel shows a project's fans and foes: { likes: [names], dislikes: [names] }. */
export function projectFans(projectId) {
  const likes = [];
  const dislikes = [];
  for (const d of DISTRICTS) {
    const t = traitsOf(d.id);
    if (t.likes.includes(projectId)) likes.push(d.name);
    if (t.dislikes.includes(projectId)) dislikes.push(d.name);
  }
  return { likes, dislikes };
}
