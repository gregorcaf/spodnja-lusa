// Debt: a city in the red pays the bank interest (part of the monthly expenses, see stats.js) and
// its citizens grumble. Deep in the red for a few months in a row, the state sends in an
// administrator and the council calls early elections (Game.nextMonth).

import { CONFIG } from '../config.js';
import { clampCitizen } from './citizens.js';
import { DEBT_NEWS } from './texts.js';
import { pick } from './util.js';

/** Monthly interest on a negative budget (0 when in the black). */
export function debtInterest(state) {
  return state.budget < 0 ? Math.round(-state.budget * CONFIG.debt.interestRate) : 0;
}

/** Months in a row below the debt limit (shown as »DOLG · n/3«). */
export function debtMonths(state) {
  return state.debtMonths || 0;
}

export function forcedAdministration(state) {
  return debtMonths(state) >= CONFIG.debt.months;
}

/** After the month's money is booked: grumbling and the count towards forced administration. Returns news. */
export function applyDebt(state) {
  const d = CONFIG.debt;
  if (state.budget >= 0) {
    state.debtMonths = 0;
    return [];
  }
  for (const c of state.citizens) {
    c.happy += d.grumble;
    clampCitizen(c);
  }
  state.debtMonths = state.budget < d.limit ? debtMonths(state) + 1 : 0;
  const n = state.debtMonths;
  if (n > 0 && n < d.months) return [pick(DEBT_NEWS.warning).replace('{n}', d.months - n)];
  if (n === 0 && Math.random() < 0.3) return [pick(DEBT_NEWS.red)];
  return [];
}
