// Live events on the map: a bear, a tractor, a wedding, a house fire, a journalist.
// One at a time; the mayor can click it (react) or ignore it until it runs out.
//
// state.mapEvent = { uid, type, district, progress 0..1, duration (game-months), path: [{x,y}], tile: {x,y} }
// Positions are in tile coordinates; the renderer animates along `path` by `progress`.

import { CONFIG } from '../config.js';
import { DISTRICTS, W, H, idx, districtOf, inBounds, isWalkable, activeDistricts, districtCenter, roadSeedIndices, rubbleTile, landmarkById } from './map.js';

import { applyEffect } from './effects.js';
import { findFirehouses } from './levers.js';
import { pick, capitalize, fillTemplate, formatEuro, randFloat } from './util.js';

// ---------------------------------------------------------------------------
// Helpers

/** A random district of the city. */
function randomDistrict(state) {
  return pick(activeDistricts(state)).id;
}

/** A fire station that is built (not still under scaffolding) and reachable by road. */
function hasFireBrigade(state) {
  return findFirehouses(state).some((f) => state.grid[idx(f.x, f.y)].build?.phase !== 'construction');
}

/** Tiles inside the city that pass the test. */
function tilesOf(state, test) {
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (districtOf(x, y) >= 0 && test(state.grid[idx(x, y)].type, x, y)) out.push({ x, y });
  return out;
}

/** Shortest road path between two road tiles (BFS), or null. */
function roadPath(state, from, to) {
  const key = (t) => idx(t.x, t.y);
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) {
      const path = [];
      for (let t = cur; t; t = prev.get(key(t))) path.unshift(t);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: cur.x + dx, y: cur.y + dy };
      if (!inBounds(n.x, n.y) || !isWalkable(state.grid[idx(n.x, n.y)].type) || prev.has(key(n))) continue;
      prev.set(key(n), cur);
      queue.push(n);
    }
  }
  return null;
}

/** A road walk of at least `minLength` tiles, preferably inside `district`. */
function randomRoadWalk(state, district, minLength) {
  const roads = tilesOf(state, (t) => isWalkable(t));
  const local = roads.filter((t) => districtOf(t.x, t.y) === district);
  for (let i = 0; i < 30; i++) {
    const a = pick(local.length ? local : roads);
    const b = pick(roads);
    const path = roadPath(state, a, b);
    if (path && path.length >= minLength) return path.slice(0, minLength + 4);
  }
  return null;
}

const vars = (district) => {
  const d = DISTRICTS[district];
  return { loc: d.loc, Loc: capitalize(d.loc), district: d.name };
};

// ---------------------------------------------------------------------------
// Event types

export const MAP_EVENTS = {
  bear: {
    icon: '🐻',
    name: 'Medved',
    duration: 0.6,
    announce: 'Medved se sprehaja {loc}! Klikni nanj, preden najde čebelnjake.',
    spawn(state) {
      // From the forest outside the map, straight through the district centre, out the other side.
      const district = randomDistrict(state);
      const { x: cx, y: cy } = districtCenter(district);
      const angle = Math.random() * Math.PI * 2;
      const r = 9;
      const path = [
        { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r },
        { x: cx, y: cy },
        { x: cx - Math.cos(angle) * r, y: cy - Math.sin(angle) * r },
      ];
      return { district, path };
    },
    action: () => `Preženi ga (lovci, ${formatEuro(1000)})`,
    click: (state, ev) => ({
      effect: { budget: -1000, districtHappy: 5 },
      extra: () => {
        // Lojze always said there was a bear.
        const lojze = state.citizens.find((c) => c.name.startsWith('Lojze'));
        if (lojze) lojze.happy = Math.min(100, lojze.happy + 15);
      },
      news: 'Lovci so medveda {loc} pospremili nazaj v gozd. Lojze: »Saj sem rekel!«',
    }),
    ignoreHint: 'Sicer: odškodnina 4.000 €, sreča v kraju −6',
    expire: () => ({
      effect: { budget: -4000, districtHappy: -6 },
      news: 'Medved je {loc} pojedel tri panje medu in en štrudl. Odškodnina: 4.000 €. Medved zanika.',
    }),
  },

  tractor: {
    icon: '🚜',
    name: 'Traktor na cesti',
    duration: 0.5,
    announce: 'Traktor je obstal sredi glavne ceste {loc}! Klikni, da ga odvlečejo.',
    spawn(state) {
      // On one of the main roads.
      const main = tilesOf(state, (t, x, y) => t === 'road' && (roadSeedIndices().includes(idx(x, y))));
      if (!main.length) return null;
      const tile = pick(main);
      return { district: districtOf(tile.x, tile.y), tile, path: [tile] };
    },
    action: () => `Odvleci ga (${formatEuro(300)})`,
    click: () => ({
      effect: { budget: -300, districtHappy: 3 },
      news: 'Traktor {loc} je odvlečen. Kmet trdi, da je samo »za minutko skočil v gostilno«.',
    }),
    ignoreHint: 'Sicer: zastoj, sreča vseh −3',
    expire: () => ({
      effect: { happy: -3 },
      news: 'Traktor je pol dneva stal sredi glavne ceste {loc}. Zastoj je segal do obvoznice.',
    }),
  },

  wedding: {
    icon: '💒',
    name: 'Svatba',
    duration: 0.5,
    announce: 'Svatba {loc}! Svatje s harmonikarjem gredo po cesti. Klikni in jim nazdravi.',
    spawn(state) {
      const district = randomDistrict(state);
      const path = randomRoadWalk(state, district, 8);
      return path ? { district, path } : null;
    },
    action: () => `Nazdravi svatom (${formatEuro(500)})`,
    click: () => ({
      effect: { budget: -500, propaganda: 4, districtHappy: 4 },
      news: 'Župan je svatom {loc} nazdravil s šnopsom in podaril kuverto. Fotografija bo v glasilu.',
    }),
    ignoreHint: 'Sicer: užaljeni svatje, sreča v kraju −3',
    expire: () => ({
      effect: { districtHappy: -3 },
      news: 'Svatje {loc} so šli mimo občine. Župan ni prišel ven. To si bodo zapomnili do tretjega kolena.',
    }),
  },

  fire: {
    icon: '🔥',
    name: 'Požar',
    duration: 0.4,
    // With a working fire station the local firefighters are on their way at once: the house is
    // saved either way, and the mayor can only show up for the photo. Without one, someone has
    // to call the city's professional brigade – or the house burns down.
    durationFor: (state) => (hasFireBrigade(state) ? 0.25 : 0.4),
    announce: (state) => (hasFireBrigade(state) ? 'Gori hiša {loc}! Domači gasilci že hitijo tja.' : 'Gori hiša {loc}! Klikni, da pokličeš gasilce.'),
    spawn(state) {
      // A new house, or a flat somewhere in the existing city.
      const houses = tilesOf(state, (t) => t === 'house' || t === 'urban');
      if (!houses.length) return null;
      const tile = pick(houses);
      return { district: districtOf(tile.x, tile.y), tile, path: [tile] };
    },
    action: (state) => (hasFireBrigade(state) ? 'Pojdi h gasilcem (fotografija za glasilo)' : `Pokliči gasilsko brigado (${formatEuro(3000)})`),
    click: (state) =>
      hasFireBrigade(state)
        ? {
            effect: { happy: 3, propaganda: 3 },
            news: 'Župan je prihitel na požar {loc} in gasilcem podajal cev. Fotografija bo na naslovnici glasila.',
          }
        : {
            effect: { budget: -3000, envy: 4 },
            news: 'Gasilska brigada je pogasila požar {loc}. Račun: 3.000 € in pripomba, da bi lahko imeli svoje gasilce.',
          },
    ignoreHint: (state) =>
      hasFireBrigade(state) ? 'Sicer: gasilci ga pogasijo sami, župan pa zamudi fotografijo.' : 'Sicer: hiša pogori, sreča v kraju −6',
    expire: (state, ev) => {
      // Our own firefighters put it out even if nobody calls them.
      if (hasFireBrigade(state)) {
        return { effect: { happy: 2 }, news: 'Domači gasilci so požar {loc} pogasili sami. Župan je za to izvedel iz novic.' };
      }
      const t = ev.tile;
      const tile = state.grid[idx(t.x, t.y)];
      // A new house burns down; in the old city "only" a flat burns out (the block stays).
      const burned = tile.type === 'house';
      if (burned) state.grid[idx(t.x, t.y)] = rubbleTile(idx(t.x, t.y), 'house', tile.variant);
      return {
        effect: { districtHappy: -6 },
        tiles: burned ? [t] : [],
        news: burned
          ? 'Hiša {loc} je pogorela do tal. Gasilcev ni poklical nihče, vsi so snemali s telefoni.'
          : 'Stanovanje {loc} je pogorelo. Gasilcev ni poklical nihče, sosedje so snemali s telefoni.',
      };
    },
  },

  journalist: {
    icon: '📷',
    name: 'Novinar',
    duration: 0.5,
    announce: 'Novinar z kamero se potika {loc}! Klikni, preden kaj najde.',
    spawn(state) {
      const district = randomDistrict(state);
      const path = randomRoadWalk(state, district, 6);
      return path ? { district, path } : null;
    },
    action: (state) =>
      state.secret >= 2000 ? `»Honorar za sodelovanje« (${formatEuro(2000)} iz skrivnega računa)` : `»Honorar« iz proračuna (${formatEuro(2000)}, tveganje afere +3)`,
    click: (state) =>
      state.secret >= 2000
        ? { effect: { secret: -2000 }, news: 'Novinar je dobil »honorar za sodelovanje« in odšel pisat o rekordni buči.' }
        : { effect: { budget: -2000, affair: 3 }, news: 'Novinar je dobil honorar iz proračuna. Na položnici piše »svetovanje«.' },
    ignoreHint: 'Sicer: pri tveganju afere od 30 % škandal (+10), drugače lepa reportaža',
    expire: (state) =>
      state.affair >= 30
        ? { effect: { affair: 10 }, news: 'Novinar je objavil članek »Kdo je pravzaprav bratranec?«. Telefoni na občini ne nehajo zvoniti.' }
        : { effect: { propaganda: 2 }, news: 'Novinar je napisal reportažo o naši idilični občini {loc}. Nič ni našel. Še.' },
  },

  // --- City events ---------------------------------------------------------

  tourists: {
    icon: '🧳',
    name: 'Turisti na Tromostovju',
    duration: 0.5,
    announce: 'Turistična skupina je zaprla Tromostovje {loc}! Domačini ne pridejo ne naprej ne nazaj.',
    spawn: (state) => spotAtLandmark(state, 'tromostovje'),
    action: () => `Pošlji Kavalirja in vodiča (${formatEuro(800)})`,
    click: () => ({
      effect: { budget: -800, districtHappy: 3, propaganda: 1 },
      news: 'Kavalir je turiste odpeljal na grad. Domačini so prečkali most prvič ta teden.',
    }),
    ignoreHint: 'Sicer: jezni domačini v Centru, sreča −4',
    expire: () => ({
      effect: { districtHappy: -4 },
      news: 'Turisti so dve uri fotografirali Tromostovje. Domačinka je zamudila k zdravniku in napisala pismo bralcev.',
    }),
  },

  pothole: {
    icon: '🕳️',
    name: 'Luknja na cesti',
    duration: 0.6,
    announce: 'Na glavni cesti {loc} se je odprla luknja, v kateri bi se lahko kopal.',
    spawn: (state) => {
      const main = tilesOf(state, (t, x, y) => t === 'road' && roadSeedIndices().includes(idx(x, y)));
      const tile = main.length ? pick(main) : null;
      return tile ? { district: districtOf(tile.x, tile.y), tile, path: [tile] } : null;
    },
    action: () => `Zakrpaj jo (${formatEuro(1500)})`,
    click: () => ({
      effect: { budget: -1500, districtHappy: 3 },
      news: 'Luknjo {loc} so zakrpali v rekordnem času. Krpa je že vidno večja od luknje.',
    }),
    ignoreHint: 'Sicer: počene gume in jezni vozniki, sreča v četrti −5',
    expire: () => ({
      effect: { districtHappy: -5, envy: 1 },
      news: 'Luknja {loc} je dobila svojo Facebook stran in 3.000 sledilcev. Avtomehaniki so zadovoljni.',
    }),
  },

  protest: {
    icon: '📢',
    name: 'Protest pred parlamentom',
    duration: 0.5,
    announce: 'Na Trgu republike se zbirajo protestniki. Transparenti so ročno poslikani – in jezni.',
    spawn: (state) => spotAtLandmark(state, 'parlament'),
    action: () => 'Pojdi med ljudi in jih poslušaj',
    click: () => ({
      effect: { happy: 2, envy: -2, propaganda: 2 },
      news: 'Župan je protestnikom razdelil čaj in poslušal. Zdaj protestirajo malo manj in malo bolj vljudno.',
    }),
    ignoreHint: 'Sicer: fovšija vseh +3, tveganje afere +3',
    expire: () => ({
      effect: { envy: 3, affair: 3 },
      news: 'Protest se je razšel. Na Facebooku pa se šele začenja.',
    }),
  },

  scooters: {
    icon: '🛴',
    name: 'Skiroji povsod',
    duration: 0.5,
    announce: 'Izposojeni skiroji so zasuli pločnik {loc}. Babica s cekarjem je obtičala.',
    spawn: (state) => {
      const district = randomDistrict(state);
      const roads = tilesOf(state, (t, x, y) => isWalkable(t) && districtOf(x, y) === district);
      const tile = roads.length ? pick(roads) : null;
      return tile ? { district, tile, path: [tile] } : null;
    },
    action: () => `Pospravi jih (${formatEuro(600)})`,
    click: () => ({
      effect: { budget: -600, districtHappy: 2 },
      news: 'Komunala je skiroje {loc} zložila ob steno. Do jutra jih bo spet nekdo razmetal.',
    }),
    ignoreHint: 'Sicer: novice pišejo o kaosu, sreča v četrti −3, glasilo −2',
    expire: () => ({
      effect: { districtHappy: -3, propaganda: -2 },
      news: 'Časopis je objavil fotografijo pločnika {loc}, polnega skirojev. Naslov: »Mesto za pešce?«',
    }),
  },

  film: {
    icon: '🎬',
    name: 'Snemanje filma',
    duration: 0.5,
    announce: 'Filmska ekipa bi {loc} za tri dni zaprla ulico. Plačajo dobro, sosedje pa so že nataknili obraz.',
    spawn: (state) => {
      const district = randomDistrict(state);
      const roads = tilesOf(state, (t, x, y) => isWalkable(t) && districtOf(x, y) === district);
      const tile = roads.length ? pick(roads) : null;
      return tile ? { district, tile, path: [tile] } : null;
    },
    action: () => `Dovoli snemanje (+${formatEuro(5000)})`,
    click: () => ({
      effect: { budget: 5000, districtHappy: -4, propaganda: 3 },
      news: 'Snemanje {loc} je končano. Mesto je zaslužilo, soseda pa sta dobila vlogo statista in zdaj ne govorita z nikomer.',
    }),
    ignoreHint: 'Sicer: ekipa gre snemat v Maribor',
    expire: () => ({
      effect: { envy: 1 },
      news: 'Filmska ekipa je odšla snemat v Maribor. Tam so jih sprejeli s cvetjem.',
    }),
  },

  roadworks: {
    icon: '🚧',
    name: 'Prekopana cesta',
    duration: 0.6,
    announce: 'Ulico {loc} so prekopali »za en teden«. Izvajalec ne odgovarja na klice.',
    spawn: (state) => {
      const district = randomDistrict(state);
      const roads = tilesOf(state, (t, x, y) => isWalkable(t) && districtOf(x, y) === district);
      const tile = roads.length ? pick(roads) : null;
      return tile ? { district, tile, path: [tile] } : null;
    },
    action: () => `Pritisni na izvajalca (${formatEuro(2000)})`,
    click: () => ({
      effect: { budget: -2000, districtHappy: 4, affair: 1 },
      news: 'Po županovem klicu so ulico {loc} zasuli v dveh dneh. Kako, nihče ne ve. Bolje, da ne vemo.',
    }),
    ignoreHint: 'Sicer: ulica ostane prekopana mesece, sreča v četrti −6',
    expire: () => ({
      effect: { districtHappy: -6 },
      news: 'Ulica {loc} je prekopana že tretji mesec. Domačini so v jarku posadili rože.',
    }),
  },
};

/** The nearest road tile to a landmark (where crowds and buses stand). */
function spotAtLandmark(state, id) {
  const l = landmarkById(id);
  if (!l) return null;
  let best = null;
  for (let y = l.y - 4; y <= l.y + 4; y++) {
    for (let x = l.x - 4; x <= l.x + 4; x++) {
      if (!inBounds(x, y) || !isWalkable(state.grid[idx(x, y)].type)) continue;
      const d = Math.hypot(x - l.x, y - l.y);
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  if (!best) return null;
  const tile = { x: best.x, y: best.y };
  return { district: districtOf(tile.x, tile.y), tile, path: [tile] };
}

export const MAP_EVENT_TYPES = Object.keys(MAP_EVENTS);

// ---------------------------------------------------------------------------
// Lifecycle

/** Tries to start an event (random type that fits). Returns it or null. */
export function spawnMapEvent(state, type = null) {
  const types = type ? [type] : [...MAP_EVENT_TYPES].sort(() => Math.random() - 0.5);
  for (const t of types) {
    const def = MAP_EVENTS[t];
    const spot = def.spawn(state);
    if (!spot) continue;
    state.mapEvent = {
      uid: `${t}-${state.monthIndex}-${Math.floor(Math.random() * 1e6)}`,
      type: t,
      district: spot.district,
      path: spot.path,
      tile: spot.tile || null,
      progress: 0,
      duration: (def.durationFor ? def.durationFor(state) : def.duration) * CONFIG.mapEvents.durationScale,
    };
    return state.mapEvent;
  }
  return null;
}

function finish(state, outcome) {
  const ev = state.mapEvent;
  state.mapEvent = null;
  const { tiles } = applyEffect(state, outcome.effect, { district: ev.district });
  outcome.extra?.();
  return { event: ev, news: fillTemplate(outcome.news, vars(ev.district)), tiles: [...tiles, ...(outcome.tiles || [])] };
}

/** The mayor clicked the event. Returns { event, news, tiles } or null. */
export function clickMapEvent(state) {
  const ev = state.mapEvent;
  if (!ev) return null;
  return { ...finish(state, MAP_EVENTS[ev.type].click(state, ev)), clicked: true };
}

/** Advances the running event by `months`; returns the result when it runs out unanswered. */
export function advanceMapEvent(state, months) {
  const ev = state.mapEvent;
  if (!ev) return null;
  ev.progress = Math.min(1, ev.progress + months / ev.duration);
  if (ev.progress < 1) return null;
  return { ...finish(state, MAP_EVENTS[ev.type].expire(state, ev)), clicked: false };
}

/** Text for the toast, the hover tooltip and the marker. */
export function describeMapEvent(state) {
  const ev = state.mapEvent;
  if (!ev) return null;
  const def = MAP_EVENTS[ev.type];
  return {
    icon: def.icon,
    name: def.name,
    announce: fillTemplate(typeof def.announce === 'function' ? def.announce(state) : def.announce, vars(ev.district)),
    action: def.action(state),
    ignoreHint: typeof def.ignoreHint === 'function' ? def.ignoreHint(state) : def.ignoreHint,
    timeLeft: 1 - ev.progress,
  };
}

export function nextMapEventDelay() {
  const m = CONFIG.mapEvents;
  return randFloat(m.minMonths, m.maxMonths);
}
