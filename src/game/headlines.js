// »Večernik« headlines: what the evening paper writes about the city right now. The ticker mixes
// them with the shuffled filler stories (newsDeck.js), so the paper reacts to the mayor.

import { CONFIG } from '../config.js';
import { HEADLINES, COLUMN, COLUMN_DONE, MARIBOR } from './content/vecernik.js';
import { DISTRICTS } from './map.js';
import { projectById, monthsLeft } from './projects.js';
import { traitsOf, wantsMet, serviceLabel } from './districts.js';
import { openPromises } from './campaign.js';
import { supportShare, averages } from './stats.js';
import { debtInterest } from './debt.js';
import { taxRate, taxLevel } from './taxes.js';
import { capitalize, fillTemplate, formatEuro, pick } from './util.js';

/** Every headline that fits the city right now (one line per topic). */
export function cityHeadlines(state) {
  const out = [];
  const add = (list, vars = {}) => out.push(fillTemplate(pick(list), vars));

  for (const r of state.projects || []) {
    const p = projectById(r.id);
    if (!p || p.kind === 'small') continue;
    if (r.phase === 'done') continue;
    if (r.annexes >= 2) add(HEADLINES.late, { project: p.name, annexes: r.annexes });
    else if (r.night) add(HEADLINES.night, { project: p.name });
    else add(HEADLINES.building, { project: p.name, done: Math.max(1, Math.round((r.total || r.left) - r.left)), left: `${monthsLeft(r)} mes.` });
  }
  const finished = (state.projects || []).filter((r) => r.phase === 'done' && projectById(r.id)?.kind !== 'small');
  if (finished.length) {
    const p = projectById(pick(finished).id);
    add(HEADLINES.done, { project: p.name });
    add(COLUMN_DONE, { project: p.name });
  }

  // A district still waiting for what it wants.
  const met = wantsMet(state);
  const waiting = DISTRICTS.filter((d) => !met[d.id] && traitsOf(d.id).wants);
  if (waiting.length) {
    const d = pick(waiting);
    add(HEADLINES.wish, { Loc: capitalize(d.loc), loc: d.loc, what: serviceLabel(traitsOf(d.id).wants) });
  }

  const tags = (state.graffiti || []).length;
  if (tags >= 2) add(HEADLINES.graffiti, { n: tags });

  if (state.budget < 0) add(HEADLINES.debt, { debt: formatEuro(-state.budget), interest: formatEuro(debtInterest(state)) });
  else if (state.budget > 300000) add(HEADLINES.rich, { budget: formatEuro(state.budget) });

  const level = taxLevel(taxRate(state));
  if (level === 'high' || level === 'veryHigh') add(HEADLINES.taxHigh, { rate: formatEuro(taxRate(state)) });
  else if (level === 'low') add(HEADLINES.taxLow, { rate: formatEuro(taxRate(state)) });

  if (state.affair >= CONFIG.campaign.attackAffairAt) add(HEADLINES.affair);
  if (state.unrest && state.unrest !== 'calm') add(HEADLINES.unrest);
  else if (averages(state).happy >= 60) add(HEADLINES.happy);

  // Elections: the countdown, the promises, and during the campaign a poll.
  const months = state.nextElectionAt - state.monthIndex;
  const promise = openPromises(state)[0];
  if (promise) add(HEADLINES.promise, { label: promise.label, months });
  if (state.campaign && state.opponentId != null) {
    const mayor = Math.round(supportShare(state) * 100);
    add(HEADLINES.poll, { mayor, rival: 100 - mayor, opponent: state.citizens[state.opponentId].name });
  } else if (months <= 12) add(HEADLINES.election, { months });

  // Every edition has the column and something about Maribor.
  out.push(pick(COLUMN), pick(MARIBOR));
  return out;
}
