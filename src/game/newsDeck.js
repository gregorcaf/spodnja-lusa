// Filler news for the ticker, dealt like a shuffled deck: every story comes once per
// round in random order, the season's own stories are mixed in, and the last story of
// one round never opens the next one. With `headlines`, every other item is a »Večernik«
// headline about the city as it is now (headlines.js), not one of the last few shown.

import { FIXED_NEWS, SEASON_NEWS } from './texts.js';
import { shuffle } from './util.js';

export class NewsDeck {
  /** @param season () => 'winter' | 'spring' | 'summer' | 'autumn' */
  /** @param headlines () => string[]  the city's headlines right now (optional) */
  constructor(season = () => null, headlines = null) {
    this.season = season;
    this.headlines = headlines;
    this.cards = [];
    this.last = null;
    this.recent = []; // headlines shown lately, so the same one doesn't come back at once
    this.paperTurn = false;
  }

  /** The next item: { text, paper } (paper = a Večernik headline). */
  nextItem() {
    this.paperTurn = !this.paperTurn;
    if (this.headlines && this.paperTurn) {
      const fresh = this.headlines().filter((h) => !this.recent.includes(h));
      if (fresh.length) {
        const text = fresh[Math.floor(Math.random() * fresh.length)];
        this.recent = [...this.recent, text].slice(-8);
        return { text, paper: true };
      }
    }
    return { text: this.next(), paper: false };
  }

  next() {
    if (!this.cards.length) this.deal();
    this.last = this.cards.pop();
    return this.last;
  }

  /** A fresh round; the season is read now, so seasonal stories follow the calendar. */
  deal() {
    this.cards = shuffle([...FIXED_NEWS, ...(SEASON_NEWS[this.season()] || [])]);
    // Cards are taken from the end: don't start the round with the story just shown.
    const top = this.cards.length - 1;
    if (top > 0 && this.cards[top] === this.last) [this.cards[0], this.cards[top]] = [this.cards[top], this.cards[0]];
  }
}
