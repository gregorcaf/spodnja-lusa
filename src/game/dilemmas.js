// Dilemma cards: picking a fitting card, filling its text and resolving a choice.

import { DILEMMAS } from './content/dilemmas.js';
import { DISTRICTS, W, H, idx, districtOf, activeDistricts } from './map.js';
import { applyEffect, describeEffect } from './effects.js';
import { pick, capitalize, fillTemplate } from './util.js';
import { municipalityForms } from './municipality.js';
import { seasonOf } from './seasons.js';
import { projectById } from './projects.js';

/** Districts that contain at least one tile of `type`. */
function districtsWith(state, type) {
  const set = new Set();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) if (state.grid[idx(x, y)].type === type) set.add(districtOf(x, y));
  }
  return [...set];
}

/** Builds a concrete card instance (district, citizen) or null if the card doesn't fit right now. */
function instantiate(card, state) {
  if (card.chain) return null; // a story step comes only when an earlier choice queued it
  if (card.once && state.onceDone?.includes(card.id)) return null;
  if (card.when && !card.when(state)) return null;
  if (card.season && seasonOf(state.month) !== card.season) return null;
  if (card.yearly != null) return null; // yearly events are drawn separately, see drawDilemma
  if (card.special) return null; // special cards (KPK) only when the game says so
  let district = null;
  if (card.districtName) district = DISTRICTS.find((d) => d.name === card.districtName)?.id ?? null;
  else if (card.district === 'random') district = pick(activeDistricts(state)).id;
  else if (card.district) {
    const options = districtsWith(state, card.district);
    if (!options.length) return null;
    district = pick(options);
  }
  let citizenId = null;
  if (card.citizen) {
    const pool = state.citizens.filter((c) => card.citizen === true || c.character === card.citizen);
    if (!pool.length) return null;
    const c = pick(pool);
    citizenId = c.id;
    if (district == null) district = c.home;
  }
  return { id: card.id, ctx: { district, citizenId } };
}

/** The next story step whose time has come, or null. */
export function dueStoryStep(state) {
  return (state.storyQueue || []).find((q) => q.at <= state.monthIndex) || null;
}

/** A yearly event due this month that hasn't been shown this year, or null. */
export function dueYearlyEvent(state) {
  const card = DILEMMAS.find((c) => c.yearly === state.month && state.yearlyDone[c.id] !== state.year);
  return card || null;
}

/** Picks the next card. Yearly events come first; other cards don't repeat until the pool is used up. */
export function drawDilemma(state) {
  // An investigation that is due comes before everything else.
  if (state.kpkDue) {
    state.kpkDue = false;
    return { id: 'kpk', ctx: { district: null, citizenId: null } };
  }
  // A story goes on where the mayor's last choice left it.
  const step = dueStoryStep(state);
  if (step) {
    state.storyQueue = state.storyQueue.filter((q) => q !== step);
    return { id: step.id, ctx: step.ctx };
  }
  const yearly = dueYearlyEvent(state);
  if (yearly) {
    state.yearlyDone[yearly.id] = state.year;
    return { id: yearly.id, ctx: { district: null, citizenId: null } };
  }
  const tryDraw = () => {
    const fresh = DILEMMAS.filter((c) => !state.usedDilemmas.includes(c.id));
    for (const card of shuffleCopy(fresh)) {
      const inst = instantiate(card, state);
      if (inst) return inst;
    }
    return null;
  };
  let inst = tryDraw();
  if (!inst) {
    state.usedDilemmas = [];
    inst = tryDraw();
  }
  if (inst) {
    state.usedDilemmas.push(inst.id);
    if (cardById(inst.id).once) state.onceDone = [...(state.onceDone || []), inst.id];
  }
  return inst;
}

function shuffleCopy(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function cardById(id) {
  return DILEMMAS.find((c) => c.id === id);
}

function fill(text, ctx, state) {
  const d = ctx.district != null ? DISTRICTS[ctx.district] : null;
  const c = ctx.citizenId != null ? state.citizens[ctx.citizenId] : null;
  return fillTemplate(
    text,
    {
      loc: d ? d.loc : '',
      Loc: d ? capitalize(d.loc) : '',
      district: d ? d.name : '',
      name: c ? c.name : '',
      first: c ? c.name.split(' ')[0] : '',
      project: ctx.project ? projectById(ctx.project)?.name : 'mestni projekt',
      opponent: state.opponentId != null ? state.citizens[state.opponentId].name : 'Protikandidat',
      ...municipalityForms(state), // {obcina}, {v obcini} … with the municipality's name
    },
    c ? c.female : false,
  );
}

/** Everything the UI needs to show a card. */
export function presentDilemma(inst, state) {
  const card = cardById(inst.id);
  return {
    title: card.title,
    text: fill(card.text, inst.ctx, state),
    options: card.options.map((o) => ({
      label: o.label,
      effects: describeEffect(o.effect, inst.ctx, state),
      unknown: !!(o.later && o.later.length),
    })),
  };
}

/** Applies the chosen option. Returns { news, tiles }. Delayed consequences are scheduled. */
export function resolveDilemma(state, inst, optionIndex) {
  const card = cardById(inst.id);
  const option = card.options[optionIndex];
  const { tiles } = applyEffect(state, option.effect, inst.ctx);
  // Story chains: the next step comes a few months later, with the same district and citizen.
  if (option.next) {
    state.storyQueue = [...(state.storyQueue || []), { id: option.next.id, at: state.monthIndex + option.next.in, ctx: inst.ctx }];
  }
  for (const l of option.later || []) {
    state.scheduled.push({
      in: l.in,
      chance: l.chance,
      effect: l.effect,
      elseEffect: l.elseEffect,
      news: l.news ? fill(l.news, inst.ctx, state) : null,
      elseNews: l.elseNews ? fill(l.elseNews, inst.ctx, state) : null,
      ctx: inst.ctx,
    });
  }
  return { news: option.news ? fill(option.news, inst.ctx, state) : null, tiles };
}
