// Saving and loading the game. The whole state is plain JSON, so a save is just a snapshot.
// Storage is passed in (localStorage in the browser, a fake in tests).

import { createState } from './game.js';
import { W, H, baseTile } from './map.js';

export const SAVE_KEY = 'nasa-obcina-save';
// Version 2: Ljubljana. Version-1 saves (the old village) can't be continued.
export const SAVE_VERSION = 2;

/** Only the tiles that differ from the baked map are saved: { i: tile }. */
function gridChanges(grid) {
  const out = {};
  for (let i = 0; i < grid.length; i++) {
    if (JSON.stringify(grid[i]) !== JSON.stringify(baseTile(i))) out[i] = grid[i];
  }
  return out;
}

export function serialize(state) {
  const { grid, ...rest } = state;
  return JSON.stringify({ version: SAVE_VERSION, savedAt: Date.now(), size: [W, H], state: { ...rest, gridChanges: gridChanges(grid) } });
}

/**
 * Turns a saved snapshot back into a state. Fields added in newer versions of the game
 * get their default values, so older saves keep working. Returns null for unusable data.
 */
export function deserialize(text) {
  try {
    const data = JSON.parse(text);
    if (!data || data.version !== SAVE_VERSION || !data.state?.gridChanges || !data.state?.citizens) return null;
    if (data.size?.[0] !== W || data.size?.[1] !== H) return null; // the map was re-baked
    const defaults = createState();
    const { gridChanges: changes, ...saved } = data.state;
    const state = { ...defaults, ...saved };
    for (const [i, tile] of Object.entries(changes)) state.grid[i] = tile;
    state.stats = { ...defaults.stats, ...saved.stats };
    state.leverMult = { ...defaults.leverMult, ...saved.leverMult };
    return state;
  } catch {
    return null;
  }
}

/** Is there a save from an older version of the game (the village) that can't be loaded? */
export function hasOutdatedSave(storage) {
  try {
    const text = storage.getItem(SAVE_KEY);
    return !!text && JSON.parse(text)?.version !== SAVE_VERSION;
  } catch {
    return false;
  }
}

export function saveGame(storage, state) {
  try {
    storage.setItem(SAVE_KEY, serialize(state));
    return true;
  } catch {
    return false; // storage full or unavailable: the game simply isn't saved
  }
}

export function loadGame(storage) {
  try {
    const text = storage.getItem(SAVE_KEY);
    return text ? deserialize(text) : null;
  } catch {
    return null;
  }
}

export function clearSave(storage) {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // nothing to clear
  }
}

/** Short description of a save for the start screen, e.g. "maj 2028 · 1. mandat". */
export function describeSave(state, monthNames) {
  return `${monthNames[state.month]} ${state.year} · ${state.term}. mandat`;
}
