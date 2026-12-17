// The second soundtrack: an original turbofolk-style dance tune, synthesised live like the polka.
// Four-on-the-floor kick, claps on 2 and 4, off-beat hi-hats, a pumping synth bass, a soft pad, and a
// synth lead in A harmonic minor with vibrato and little slides into the notes. No audio files.

import { CONFIG } from '../config.js';

// Each bar is 4/4 = eight eighth notes. Melody tokens: [midi | null (rest), length in eighths].
const CHORDS = {
  Am: { root: 45, pad: [57, 60, 64] },
  Dm: { root: 50, pad: [57, 62, 65] },
  E: { root: 40, pad: [56, 59, 64] },
};

const Gs4 = 68, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77, Gs5 = 80, A5 = 81;

const SECTIONS = [
  {
    chords: ['Am', 'Am', 'Dm', 'Dm', 'E', 'E', 'Am', 'Am'],
    melody: [
      [[E5, 1], [F5, 1], [E5, 1], [D5, 1], [C5, 2], [B4, 1], [C5, 1]],
      [[A4, 3], [null, 1], [A4, 1], [C5, 1], [E5, 1], [A5, 1]],
      [[A5, 2], [Gs5, 1], [A5, 1], [F5, 2], [E5, 1], [D5, 1]],
      [[F5, 3], [E5, 1], [D5, 4]],
      [[E5, 1], [F5, 1], [Gs5, 1], [A5, 1], [Gs5, 2], [F5, 1], [E5, 1]],
      [[D5, 1], [C5, 1], [B4, 1], [Gs4, 1], [B4, 4]],
      [[C5, 1], [B4, 1], [C5, 1], [E5, 1], [D5, 2], [C5, 1], [B4, 1]],
      [[A4, 4], [null, 4]],
    ],
  },
  {
    chords: ['Dm', 'Dm', 'Am', 'Am', 'E', 'E', 'Am', 'Am'],
    melody: [
      [[D5, 1], [F5, 1], [A5, 2], [A5, 1], [Gs5, 1], [A5, 1], [F5, 1]],
      [[A5, 4], [null, 2], [F5, 1], [Gs5, 1]],
      [[A5, 1], [Gs5, 1], [F5, 1], [E5, 1], [F5, 1], [E5, 1], [D5, 1], [C5, 1]],
      [[E5, 4], [null, 2], [C5, 1], [D5, 1]],
      [[E5, 2], [F5, 1], [E5, 1], [D5, 1], [E5, 1], [F5, 1], [Gs5, 1]],
      [[A5, 1], [Gs5, 1], [F5, 1], [E5, 1], [D5, 2], [B4, 2]],
      [[C5, 1], [E5, 1], [A5, 1], [E5, 1], [C5, 1], [B4, 1], [Gs4, 1], [B4, 1]],
      [[A4, 4], [null, 4]],
    ],
  },
];

function buildSteps() {
  const steps = [];
  for (const section of SECTIONS) {
    section.melody.forEach((bar, b) => {
      const chord = CHORDS[section.chords[b]];
      const barSteps = Array.from({ length: 8 }, (_, pos) => ({ chord, pos, melody: null }));
      let pos = 0;
      for (const [midi, len] of bar) {
        if (midi != null) barSteps[pos].melody = { midi, len };
        pos += len;
      }
      steps.push(...barSteps);
    });
  }
  return steps;
}

export const TURBO = {
  steps: buildSteps(),
  tempo: () => CONFIG.audio.turboTempo,
  /** One eighth note: the beat, the bass, the pad at the start of a bar, and the lead. */
  play(m, s, t) {
    const e = m.eighth();
    if (s.pos % 2 === 0) kick(m, t);
    if (s.pos === 2 || s.pos === 6) clap(m, t);
    if (s.pos % 2 === 1) {
      hat(m, t);
      // The pumping bass sits between the kicks, alternating root and octave.
      m.voice({ type: 'square', midi: s.chord.root + (s.pos % 4 === 3 ? 12 : 0), t, dur: e * 0.8, gain: 0.11, cutoff: 520, attack: 0.005, release: 0.06 });
    }
    if (s.pos === 0) for (const n of s.chord.pad) m.voice({ type: 'sawtooth', midi: n, t, dur: e * 7.5, gain: 0.018, cutoff: 1100, detune: 9, attack: 0.15, release: 0.4 });
    if (s.melody) lead(m, s.melody.midi, t, s.melody.len * e * 0.95);
  },
};

/** The synth lead: two detuned voices, a slide up from a semitone below, and vibrato. */
function lead(m, midi, t, dur) {
  const ctx = m.ctx;
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 3200;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(0.08, t + 0.02);
  amp.gain.setValueAtTime(0.08, t + Math.max(0.02, dur - 0.06));
  amp.gain.linearRampToValueAtTime(0, t + dur);
  filter.connect(amp).connect(m.master);
  // Vibrato that grows in after the attack.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 6.2;
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(dur > 0.3 ? 28 : 8, t + Math.min(0.25, dur));
  lfo.connect(depth);
  lfo.start(t);
  lfo.stop(t + dur + 0.02);
  for (const [type, cents] of [['sawtooth', -6], ['square', 6]]) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.detune.value = cents;
    osc.frequency.setValueAtTime(f / Math.pow(2, 1 / 12), t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    depth.connect(osc.detune);
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

function kick(m, t) {
  const ctx = m.ctx;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.45, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  osc.connect(amp).connect(m.master);
  osc.start(t);
  osc.stop(t + 0.27);
}

/** A burst of filtered noise (claps and hi-hats). */
function noise(m, t, { type, freq, gain, decay }) {
  const ctx = m.ctx;
  const src = ctx.createBufferSource();
  src.buffer = m.noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + decay);
  src.connect(filter).connect(amp).connect(m.master);
  src.start(t);
  src.stop(t + decay + 0.02);
}

const clap = (m, t) => noise(m, t, { type: 'bandpass', freq: 1500, gain: 0.12, decay: 0.12 });
const hat = (m, t) => noise(m, t, { type: 'highpass', freq: 8000, gain: 0.04, decay: 0.04 });
