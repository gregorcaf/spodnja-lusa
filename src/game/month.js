// Turn handling: advance one month and produce the monthly report.

import { CONFIG } from '../config.js';
import { MONTHS } from './texts.js';
import { clampCitizen, pickThought } from './citizens.js';
import { recoverLevers } from './levers.js';
import { monthlyIncome, monthlyExpenses, districtStats, specialDeals } from './stats.js';
import { tickModifiers, runScheduled } from './effects.js';
import { tickWishes } from './wishes.js';
import { applyMonthlyTax } from './taxes.js';
import { tickMayorCooldowns } from './mayor.js';
import { applyMonthlyUnrest, assignProtesters } from './unrest.js';
import { applyMonthlyServices } from './services.js';
import { applyDebt } from './debt.js';
import { applyDistrictMoods, traitsOf } from './districts.js';
import { applyStreetLife } from './streetLife.js';
import { pick } from './util.js';

export function dateLabel(state) {
  return `${MONTHS[state.month]} ${state.year}`;
}

export function advanceMonth(state) {
  const closedMonth = dateLabel(state);
  const income = monthlyIncome(state);
  const expenses = monthlyExpenses(state);
  const startBudget = state.budget;
  const special = specialDeals(state);

  state.budget += income.total - expenses.total + special;
  const debtNews = applyDebt(state);
  const unrest = applyMonthlyUnrest(state);
  // Riot months in a row: after a few, the council loses patience (see Game.nextMonth).
  state.riotMonths = state.unrest === 'riot' ? (state.riotMonths || 0) + 1 : 0;
  if (unrest.level === 'riot' && unrest.damage?.type) state.stats.burned += 1;
  tickModifiers(state);
  // Delayed consequences of earlier dilemma choices.
  const events = runScheduled(state);
  const wishNews = tickWishes(state);

  const m = CONFIG.month;
  for (const c of state.citizens) {
    c.happy += (m.happinessTarget - c.happy) * m.happinessPull;
    c.envy += (m.envyDrift + state.extraEnvyDrift) * traitsOf(c.home).envy;
    // Old grudges fade a little: envy relaxes toward its resting level (it still drifts upward).
    c.envy += (m.envyRest - c.envy) * m.envyPull;
    clampCitizen(c);
  }
  const taxNews = applyMonthlyTax(state);
  // Clinic and shops (before the month changes).
  const serviceNews = applyMonthlyServices(state);
  const districtNews = applyDistrictMoods(state);
  const streetNews = applyStreetLife(state);
  tickMayorCooldowns(state);
  state.propaganda = Math.max(0, state.propaganda - m.propagandaDecay);
  state.affair = Math.max(0, state.affair - m.affairDecay);
  recoverLevers(state);

  // Snow lasts only until the next month.
  state.snow = false;
  state.monthProgress = 0;

  state.monthIndex += 1;
  state.month += 1;
  if (state.month > 11) {
    state.month = 0;
    state.year += 1;
    state.envelopesThisYear = 0; // envelope prices start over every January
  }

  // Moods changed, so the crowd on the street may change too.
  assignProtesters(state);

  const ds = districtStats(state);
  const happiest = ds.reduce((a, b) => (b.happy > a.happy ? b : a));
  const enviest = ds.reduce((a, b) => (b.envy > a.envy ? b : a));
  const thinker = pick(state.citizens);
  thinker.thought = pickThought(thinker, state);

  return {
    month: closedMonth,
    newMonth: dateLabel(state),
    income: {
      base: income.base,
      taxes: income.taxes,
      strike: income.strike,
      houses: income.houses,
      rate: income.rate,
      business: income.business,
      education: income.education,
      total: income.total,
    },
    expenses: { base: expenses.base, upkeep: expenses.upkeep, interest: expenses.interest, total: expenses.total },
    special,
    balance: income.total - expenses.total + special - (unrest.damage ? unrest.damage.cost : 0),
    events,
    wishNews: [...debtNews, ...wishNews, ...taxNews, ...serviceNews, ...districtNews, ...streetNews],
    unrest: unrest.level,
    damage: unrest.damage,
    startBudget,
    budget: state.budget,
    happiest: { name: happiest.district.name, value: happiest.happy },
    enviest: { name: enviest.district.name, value: enviest.envy },
    thought: { name: thinker.name, text: thinker.thought },
  };
}
