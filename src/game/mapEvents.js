// Live events on the map: a bear, a tractor, a wedding, a house fire, a journalist.
// One at a time; the mayor can click it (react) or ignore it until it runs out.
//
// state.mapEvent = { uid, type, district, progress 0..1, duration (game-months), path: [{x,y}], tile: {x,y}, project? }
// Positions are in tile coordinates; the renderer animates along `path` by `progress`.

import { CONFIG } from '../config.js';
import { DISTRICTS, W, H, idx, districtOf, inBounds, isWalkable, activeDistricts, districtCenter, roadSeedIndices, rubbleTile, landmarkById } from './map.js';

import { applyEffect } from './effects.js';
import { findFirehouses } from './levers.js';
import { projectById, projectState, projectDistrict, projectPoint } from './projects.js';
import { EX_MAYOR } from './content/stories.js';
import { bikesStarted, promiseBikeLanes, freeWall, tagWall } from './streetLife.js';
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

const vars = (ev) => {
  const d = DISTRICTS[ev.district];
  return { loc: d.loc, Loc: capitalize(d.loc), district: d.name, name: ev.project ? projectById(ev.project).name : '' };
};

/** Spawn spot for a project's event: the nearest street to the site (or to the street's district centre). */
function projectSpot(state, opts) {
  const p = opts?.project ? projectById(opts.project) : null;
  const at = p && projectPoint(p, projectState(state, p.id));
  if (!at) return null;
  const spot = spotNear(state, Math.round(at.x), Math.round(at.y), 6);
  return spot && { ...spot, district: projectDistrict(p) };
}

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

  // A building site's neighbours have had enough (started by Game.nextMonth, never at random).
  siteProtest: {
    icon: '🪧',
    name: 'Protest na gradbišču',
    duration: 0.5,
    announce: 'Sosedje gradbišča »{name}« protestirajo. Hrupa, prahu in obvozov je dovolj.',
    spawn: projectSpot,
    action: () => `Postavi protihrupne stene (${formatEuro(2000)})`,
    click: () => ({
      effect: { budget: -2000, districtHappy: 4, propaganda: 1 },
      news: 'Župan je obiskal gradbišče »{name}«. Sosedje so dobili protihrupne stene in obljubo, da bo kmalu konec.',
    }),
    ignoreHint: () => `Sicer: sreča v četrti −5, tveganje afere +3, gradbišče stoji ${CONFIG.projects.protestDelay} mes.`,
    expire: (state, ev) => ({
      effect: { districtHappy: -5, affair: 3 },
      extra: () => {
        const r = projectState(state, ev.project);
        if (r?.phase === 'building') r.left += CONFIG.projects.protestDelay;
      },
      news: 'Protestniki so gradbišče »{name}« zaprli z verigami. Izvajalec je zaračunal tudi dneve, ko ni delal.',
    }),
  },

  // A big site reached its last stage: the topping-out party (»likof«) with the workers.
  topping: {
    icon: '🍻',
    name: 'Likof',
    duration: 0.45,
    announce: 'Na gradbišču »{name}« je likof! Delavci so na streho postavili smrečico in odprli zaboj piva.',
    spawn: projectSpot,
    action: () => 'Pridruži se delavcem',
    click: (state, ev) => ({
      effect: { propaganda: 2, districtHappy: 3 },
      // Workers who drank with the mayor work a little faster.
      extra: () => {
        const r = projectState(state, ev.project);
        if (r?.phase === 'building') r.left = Math.max(0.5, r.left - CONFIG.projects.toppingBoost);
      },
      news: 'Župan je na likofu »{name}« nazdravil z delavci. Obljubili so, da bodo končali prej. Po likofu.',
    }),
    ignoreHint: 'Sicer: delavci so užaljeni, sreča v četrti −1',
    expire: () => ({
      effect: { districtHappy: -1 },
      news: 'Likof na gradbišču »{name}« je minil brez župana. Delavci so smrečico obesili na njegov avto.',
    }),
  },

  // A project is finished: ribbon, cameras and a podium (started when a project opens).
  opening: {
    icon: '✂️',
    name: 'Otvoritev',
    duration: 0.45,
    announce: '»{name}« je končan! Trak je napet, kamere so tu. Kje je župan?',
    spawn: projectSpot,
    action: () => 'Prereži trak',
    click: () => ({
      effect: { propaganda: 5, districtHappy: 4, happy: 1 },
      news: 'Župan je prerezal trak in odprl »{name}«. Fotografija je na vseh naslovnicah.',
    }),
    // Missing it only loses the bonus (a penalty would make building worse than doing nothing).
    ignoreHint: () => `Sicer: trak prereže ${EX_MAYOR} in pobere zasluge`,
    expire: () => ({
      effect: {},
      news: `Župana ni bilo na otvoritvi. Trak »{name}« je prerezal bivši župan ${EX_MAYOR} in razložil, da je bil projekt itak njegova ideja.`,
    }),
  },

  // A critical mass of cyclists rides through the city (more of them until the bike lanes are under way).
  cyclists: {
    icon: '🚲',
    name: 'Kolesarski protest',
    duration: 0.6,
    announce: 'Kolesarji protestirajo {loc}: »Hočemo steze, ne pločnikov!« Kolona je dolga in glasno zvoni.',
    spawn(state, opts) {
      if (!opts.forced && bikesStarted(state) && Math.random() < 0.7) return null; // with lanes on the way, rarely
      const district = pick(['Trnovo', 'Center', 'Šiška', 'Bežigrad'].map((n) => DISTRICTS.find((d) => d.name === n)?.id).filter((id) => id != null));
      const path = randomRoadWalk(state, district, 14);
      return path ? { district, path } : null;
    },
    action: (state) => (bikesStarted(state) ? 'Pokaži jim gradbišče stez' : 'Obljubi kolesarske steze'),
    click: (state) => ({
      effect: { districtHappy: 4, happy: 1 },
      // A promise is remembered (streetLife.js): without lanes in a few months, it comes back.
      extra: () => promiseBikeLanes(state),
      news: bikesStarted(state)
        ? 'Župan je kolesarje peljal na gradbišče stez. Kolesarji so zadovoljni, bager je zvonil nazaj.'
        : 'Župan je kolesarjem obljubil steze. Zapisali so si datum. Z alkoholnim flomastrom.',
    }),
    ignoreHint: 'Sicer: zastoj, sreča v četrti −3, fovšija +2',
    expire: () => ({
      effect: { districtHappy: -3, envy: 2 },
      news: 'Kolesarski protest je {loc} ustavil promet za dve uri. Vozniki so trobili, kolesarji so zvonili nazaj.',
    }),
  },

  // A concert night at Metelkova.
  metelkova: {
    icon: '🎸',
    name: 'Koncert na Metelkovi',
    duration: 0.45,
    announce: 'Na Metelkovi je nocoj koncert. Bend se imenuje »Nezaupnica«. Mladi pričakujejo župana.',
    spawn: (state) => spotAtLandmark(state, 'metelkova'),
    action: () => 'Pojdi na koncert',
    click: (state) => ({
      effect: { districtHappy: 3, happy: 2, propaganda: 2 },
      // Sometimes a photo of the mayor at the bar makes the front page.
      extra: () =>
        state.scheduled.push({
          in: 1,
          chance: 0.25,
          effect: { affair: 4 },
          news: 'Časopis je objavil fotografijo župana na Metelkovi ob dveh zjutraj. Naslov: »Mestna uprava dela pozno«.',
          ctx: {},
        }),
      news: 'Župan je prišel na koncert na Metelkovo. Bend mu je posvetil pesem. Naslov pesmi je bolje ne ponavljati.',
    }),
    ignoreHint: 'Sicer: propaganda −1',
    expire: () => ({
      effect: { propaganda: -1 },
      news: 'Na Metelkovi so župana čakali do jutra. Bend je napisal novo pesem: »Kje si, župan?«',
    }),
  },

  // The Dragons tag a wall (more often right after a derby). An ignored tag stays on the wall.
  graffiti: {
    icon: '🎨',
    name: 'Grafiti',
    duration: 0.45,
    announce: 'Dragonsi rišejo grafite po fasadi {loc}. Sprej je zelen, zmaj je kar posrečen.',
    spawn(state, opts) {
      if (!opts.forced && !(state.fansRestless > 0) && Math.random() < 0.5) return null;
      // A legal wall or patrols at night keep most of the spray off the façades.
      if (!opts.forced && state.modifiers.some((m) => m.key === 'legal-wall' || m.key === 'zero-tolerance') && Math.random() < 0.6) return null;
      const wall = freeWall(state);
      if (!wall) return null;
      const road = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: wall.x + dx, y: wall.y + dy })).find((t) => inBounds(t.x, t.y) && isWalkable(state.grid[idx(t.x, t.y)].type));
      return { district: wall.d, tile: road, path: [road], wall };
    },
    action: () => `Pokliči komunalo (${formatEuro(800)})`,
    click: () => ({
      effect: { budget: -800, districtHappy: 2 },
      news: 'Komunala je Dragonse {loc} prekinila sredi zmaja. Ostal je samo rep.',
    }),
    ignoreHint: 'Sicer: grafit ostane na fasadi in kvari voljo v četrti',
    expire: (state, ev) => ({
      effect: { districtHappy: -2 },
      extra: () => tagWall(state, ev.wall),
      news: 'Na fasadi {loc} je nov grafit. Dragonsi so se podpisali, komunala bo prišla »po planu«.',
    }),
  },

  // With Stožice finished, the fans sometimes paint something the city is proud of.
  mural: {
    icon: '🐉',
    name: 'Zmajev mural',
    duration: 0.45,
    announce: 'Dragonsi so {loc} čez noč naslikali ogromnega zmaja. Lep je. Mesto ne ve, ali bi ga pohvalilo ali kaznovalo.',
    spawn(state, opts) {
      const stadium = (state.projects || []).some((r) => r.id === 'stozice' && r.phase === 'done');
      if (!stadium || (!opts.forced && Math.random() < 0.6)) return null;
      const wall = freeWall(state);
      if (!wall) return null;
      const road = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: wall.x + dx, y: wall.y + dy })).find((t) => inBounds(t.x, t.y) && isWalkable(state.grid[idx(t.x, t.y)].type));
      return { district: wall.d, tile: road, path: [road] };
    },
    action: () => 'Razglasi ga za umetnost',
    click: () => ({
      effect: { propaganda: 3, happy: 2 },
      news: 'Župan je zmaja {loc} razglasil za mestno umetnino. Dragonsi so zmedeni, turisti navdušeni.',
    }),
    ignoreHint: 'Sicer: nič – zmaj ostane in ga vsi fotografirajo',
    expire: () => ({
      effect: { districtHappy: 1 },
      news: 'Zmaj {loc} je postal najbolj fotografirana fasada v mestu. Občina se ni odzvala, Instagram pa.',
    }),
  },

  // A Kralji ulice seller on Prešernov trg.
  streetPaper: {
    icon: '📰',
    name: 'Kralji ulice',
    duration: 0.45,
    announce: 'Na Prešernovem trgu prodajalec ponuja novo številko Kraljev ulice. Na naslovnici je mestni proračun.',
    spawn: (state) => spotAtLandmark(state, 'presernov'),
    action: () => 'Kupi časopis',
    click: () => ({
      effect: { budget: -2, propaganda: 1, districtHappy: 2 },
      news: 'Župan je kupil Kralje ulice in prebral članek o mestnem proračunu. Prodajalec ga je razumel bolje.',
    }),
    ignoreHint: 'Sicer: fotografija v časopisu, propaganda −1',
    expire: () => ({
      effect: { propaganda: -1 },
      news: 'Fotograf je ujel župana, ki je hitel mimo prodajalca Kraljev ulice. Fotografija je zdaj na naslovnici. Kraljev ulice.',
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
  return l ? spotNear(state, l.x, l.y, 4) : null;
}

/** The nearest walkable tile within `r` tiles of (cx, cy), as an event spot. */
function spotNear(state, cx, cy, r) {
  let best = null;
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (!inBounds(x, y) || !isWalkable(state.grid[idx(x, y)].type)) continue;
      const d = Math.hypot(x - cx, y - cy);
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

/**
 * Tries to start an event (random type that fits). Returns it or null.
 * `opts.project` ties a site protest or an opening to its project.
 */
export function spawnMapEvent(state, type = null, opts = {}) {
  const types = type ? [type] : [...MAP_EVENT_TYPES].sort(() => Math.random() - 0.5);
  for (const t of types) {
    const def = MAP_EVENTS[t];
    // A type asked for by name skips the »not this time« dice (but not its conditions).
    const spot = def.spawn(state, { ...opts, forced: type != null });
    if (!spot) continue;
    state.mapEvent = {
      uid: `${t}-${state.monthIndex}-${Math.floor(Math.random() * 1e6)}`,
      type: t,
      district: spot.district,
      path: spot.path,
      tile: spot.tile || null,
      project: opts.project || null,
      wall: spot.wall || null, // the wall a graffiti event is about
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
  return { event: ev, news: fillTemplate(outcome.news, vars(ev)), tiles: [...tiles, ...(outcome.tiles || [])] };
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
    announce: fillTemplate(typeof def.announce === 'function' ? def.announce(state) : def.announce, vars(ev)),
    action: def.action(state),
    ignoreHint: typeof def.ignoreHint === 'function' ? def.ignoreHint(state) : def.ignoreHint,
    timeLeft: 1 - ev.progress,
  };
}

export function nextMapEventDelay() {
  const m = CONFIG.mapEvents;
  return randFloat(m.minMonths, m.maxMonths);
}
