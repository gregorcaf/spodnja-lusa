// The election campaign: promises the mayor makes when it starts (checked during the next term), the
// opponent's monthly attacks on the mayor's weak spots, and the TV debate the month before the vote.
//
// state.promiseOffer  promises on offer while the mayor chooses (the game waits), or null
// state.promises      [{ kind, target, label, term, status: 'open' | 'kept' | 'broken' }]
//                     `term` is the term the promise is for (the one after the election it was made in)

import { CONFIG } from '../config.js';
import { PROMISE_TEXTS, PROMISE_NEWS, ATTACKS } from './content/campaign.js';
import { PROJECTS } from './content/projects.js';
import { DISTRICTS } from './map.js';
import { clampCitizen } from './citizens.js';
import { projectState, projectDistrict, projectById } from './projects.js';
import { traitsOf, wantsMet, serviceLabel } from './districts.js';
import { districtStats } from './stats.js';
import { taxRate } from './taxes.js';
import { clamp, fillTemplate, formatEuro, pick } from './util.js';

const cfg = () => CONFIG.campaign;

function promiseLabel(p) {
  const d = p.district != null ? DISTRICTS[p.district] : null;
  return fillTemplate(PROMISE_TEXTS[p.kind].label, {
    rate: formatEuro(p.target ?? 0),
    project: p.kind === 'project' ? projectById(p.target)?.name : '',
    District: d ? d.name : '',
    what: p.kind === 'wish' ? serviceLabel(traitsOf(p.district).wants) : '',
  });
}

/** What the mayor may promise right now (a handful of options, each with a ready label). */
export function promiseOptions(state) {
  const out = [{ kind: 'tax', target: taxRate(state) }];
  if (state.budget >= 0) out.push({ kind: 'debt' });
  // A big project: one that is being built (easy) and the cheapest that isn't started (bold).
  const big = PROJECTS.filter((p) => p.kind !== 'small' && projectState(state, p.id)?.phase !== 'done');
  const building = big.filter((p) => projectState(state, p.id));
  const fresh = big.filter((p) => !projectState(state, p.id)).sort((a, b) => a.cost - b.cost);
  for (const p of [building[0], fresh[0]].filter(Boolean)) out.push({ kind: 'project', target: p.id, district: projectDistrict(p) });
  // The unhappiest district that still waits for its service.
  const met = wantsMet(state);
  const waiting = districtStats(state)
    .filter((d) => !met[d.district.id] && traitsOf(d.district.id).wants)
    .sort((a, b) => a.happy - b.happy)[0];
  if (waiting) out.push({ kind: 'wish', district: waiting.district.id });
  if ((state.graffiti || []).length) out.push({ kind: 'clean' });
  return out.map((p) => ({ ...p, icon: PROMISE_TEXTS[p.kind].icon, label: promiseLabel(p) }));
}

/** The campaign started: settle the last term's promises, then offer new ones. Returns news. */
export function startCampaign(state) {
  const news = settlePromises(state);
  state.promiseOffer = promiseOptions(state);
  return news;
}

/** The mayor picked promises (indices into the offer, at most CONFIG.campaign.maxPromises). Returns news. */
export function makePromises(state, picks) {
  const offer = state.promiseOffer || [];
  state.promiseOffer = null;
  const chosen = [...new Set(picks)].slice(0, cfg().maxPromises).map((i) => offer[i]).filter(Boolean);
  const news = [];
  for (const p of chosen) {
    state.promises = [...(state.promises || []), { kind: p.kind, target: p.target ?? null, district: p.district ?? null, label: p.label, term: state.term + 1, status: 'open' }];
    // A promise sounds good today: the voters believe it (for now).
    state.propaganda += cfg().promiseBoost;
    if (p.district != null) {
      for (const c of state.citizens) {
        if (c.home !== p.district) continue;
        c.happy += cfg().promiseDistrictHappy;
        clampCitizen(c);
      }
    }
    const d = p.district != null ? DISTRICTS[p.district] : null;
    news.push(fillTemplate(PROMISE_TEXTS[p.kind].made, { rate: formatEuro(p.target ?? 0), project: p.kind === 'project' ? projectById(p.target)?.name : '', loc: d?.loc || '', what: p.kind === 'wish' ? serviceLabel(traitsOf(p.district).wants) : '' }));
  }
  return news;
}

/** Promises for the current term that are still open. */
export function openPromises(state) {
  return (state.promises || []).filter((p) => p.status === 'open' && p.term === state.term);
}

/** Is the promise fulfilled right now? */
function isKept(state, p) {
  switch (p.kind) {
    case 'tax':
      return taxRate(state) <= p.target;
    case 'debt':
      return state.budget >= 0;
    case 'project':
      return projectState(state, p.target)?.phase === 'done';
    case 'wish':
      return wantsMet(state)[p.district];
    case 'clean':
      return !(state.graffiti || []).length;
    default:
      return true;
  }
}

function breakPromise(state, p) {
  p.status = 'broken';
  state.affair = clamp(state.affair + cfg().brokenAffair);
  for (const c of state.citizens) {
    c.happy += cfg().brokenHappy;
    clampCitizen(c);
  }
  return fillTemplate(pick(PROMISE_NEWS.broken), { label: p.label });
}

function keepPromise(state, p) {
  p.status = 'kept';
  state.propaganda += cfg().keptPropaganda;
  for (const c of state.citizens) {
    c.happy += cfg().keptHappy;
    clampCitizen(c);
  }
  return fillTemplate(pick(PROMISE_NEWS.kept), { label: p.label });
}

/** Monthly: the tax and the debt promises break the moment they are broken. Returns news. */
export function checkPromises(state) {
  const news = [];
  for (const p of openPromises(state)) {
    if ((p.kind === 'tax' || p.kind === 'debt') && !isKept(state, p)) news.push(breakPromise(state, p));
  }
  return news;
}

/** At the next campaign: every promise still open is either kept or broken now. Returns news. */
export function settlePromises(state) {
  return openPromises(state).map((p) => (isKept(state, p) ? keepPromise(state, p) : breakPromise(state, p)));
}

/** The mayor's weakest spot, as the opponent sees it: { key, vars }. */
export function weakSpot(state) {
  const broken = (state.promises || []).find((p) => p.status === 'broken' && p.term === state.term);
  if (broken) return { key: 'promises', vars: { label: broken.label } };
  if (state.budget < 0) return { key: 'debt', vars: {} };
  if (state.affair >= cfg().attackAffairAt) return { key: 'affair', vars: {} };
  if ((state.graffiti || []).length >= cfg().attackGraffitiAt) return { key: 'graffiti', vars: {} };
  const met = wantsMet(state);
  const waiting = DISTRICTS.filter((d) => !met[d.id] && traitsOf(d.id).wants);
  if (waiting.length >= cfg().attackWishesAt) return { key: 'wishes', vars: { District: pick(waiting).name } };
  const late = (state.projects || []).find((r) => r.phase === 'building' && r.annexes >= 2);
  if (late) return { key: 'late', vars: { project: projectById(late.id).name } };
  return { key: 'none', vars: {} };
}

function opponentName(state) {
  return state.opponentId != null ? state.citizens[state.opponentId].name : 'Protikandidat';
}

/** A campaign month: the opponent attacks the weak spot; it hurts more the weaker the spot. Returns news. */
export function opponentAttack(state) {
  const spot = weakSpot(state);
  const hit = spot.key === 'none' ? cfg().attackMild : cfg().attackHit;
  for (const c of state.citizens) {
    if (c.id === state.opponentId) continue;
    c.happy -= hit;
    clampCitizen(c);
  }
  return fillTemplate(ATTACKS[spot.key], { opponent: opponentName(state), ...spot.vars });
}

/** Which debate cards come, in order: the opening, the weak spot (or the vision), the closing word. */
export function debateCards(state) {
  const spot = weakSpot(state).key;
  const middle = { debt: 'debate-debt', graffiti: 'debate-graffiti', wishes: 'debate-wishes', affair: 'debate-affair', promises: 'debate-promises' }[spot] || 'debate-vision';
  return ['debate-open', middle, 'debate-close'];
}

/** Puts the TV debate on the calendar: the month before the vote. */
export function scheduleDebate(state) {
  const at = state.nextElectionAt - 1;
  const ctx = { district: null, citizenId: null };
  state.storyQueue = [...(state.storyQueue || []), ...debateCards(state).map((id) => ({ id, at, ctx }))];
}

