# Plan: the game moves to Ljubljana

This document is the brief for several separate Claude Code sessions. **Each session does one phase**
(sometimes half of one), on its own branch, and ends with a PR. Read the whole document once, then work
only on your phase. If something here turns out to be wrong in the code, follow the code, fix the
document in the same PR, and say so in the PR description.

---

## 0. Status (2026-12-25)

**Where we are:** everything below is merged to `main` (PRs #9–#15) and live on GitHub Pages.
In progress: `feature/project-models` (better 3D models for finished projects, done, not yet merged).

Phases 1–5 were done in one go on the `ljubljana` branch (not yet committed), then the map was
reworked to look like a real-geometry model (in the spirit of tinyljubljana.si):

- **Two baked files** (`node scripts/ljubljana/bake.mjs`):
  `src/maps/ljubljana.data.json` is the invisible **game grid** (167×148 tiles of 60 m: what can be
  built where, districts, residents, heights, landmarks, and where the real street runs on each
  street tile); `public/maps/ljubljana.geo.json` (~1.5 MB) is the **real geometry** the city is drawn
  from: river areas and centre lines, all streets, main rail lines only, parks, woods and ~31.000
  building outlines with heights.
- **Rendering:** `render/geoLayer.js` draws the geometry (buildings raised with pitched red or flat
  grey roofs, ribbons for streets/rail/rivers, instanced trees); `render/world.js` draws terrain and
  only what the mayor builds on tiles; hand-made models remain for the castle, Tromostovje,
  Zmajski most, Prešernov trg, Stolnica, the market and Tivoli. North is up (camera from the south).
  ~100 draw calls; ~3M triangles including the shadow pass.
- **Game on the grid:** build on meadows and redevelopment sites; the city's own streets (`tile.street`)
  can't be demolished or wrecked; demolition gives back the baked tile (`rubbleTile`); people and
  cars walk on the real street position (street anchors in `tileToWorld`).
- **Districts:** 13 on the map (Črnuče, Sostro, Šmarna gora lie outside the box; Polje merged into Moste).

- **Projects instead of tile building (2026-12-17):** the build menus are gone. 🏗️ *Projekti* opens real
  projects on real plots and streets (`content/projects.js`: Stožice, kanal C0, the new station, Rog,
  Kolizej, Tobačna, Šmartinsko partnerstvo, non-profit housing, Slovenska without cars, the tram, bike
  lanes), each built by a public tender or the cousin's firm (cheaper, money to the secret account,
  more delays and annexes). 🏘️ *V četrti* orders services per district; the game picks a free plot
  away from the old blocks (`projects.js` `placeService`). Sites and named streets are baked
  (`SITES`, `NAMED_STREETS` in `places.mjs`); `render/projects.js` draws building sites, finished
  projects fitted to their plots and street overlays. The tile tools (`game.act`) remain for the
  game logic and tests, but not in the UI.

- **Live events:** the five old ones (bear, tractor, wedding, fire, journalist) plus six city ones
  (tourists on Tromostovje, a pothole, a protest at the parliament, scooters, a film crew, a dug-up
  street). The mayor no longer walks to an event: clicking it deals with it at once, and the event
  banner is clickable and moves the view to the event.

### Phase 2 decisions (taken while building; change them if you disagree)

1. **Scale:** the existing city has real residents (shown, used for election weights), but pays tax as a
   few large households (`CONFIG.population.urbanPerHousehold` = 14.000 residents each). New buildings
   add households as before (100 residents each), so money stays at the game's familiar scale.
   Population thresholds for the factory, clinic and schools were removed (a city always qualifies).
2. **Districts:** 13 named labels, two named citizens per district (26). Envy per build is scaled by
   `CONFIG.envy.multiplier` = 0.3; rivals ×1.3 (Center is envied by everyone).
3. **Buildings:** vineyard and cemetery removed (Žale is a landmark); church is not a tile type any more.
4. **Expansion:** no land buying; meadows and the redevelopment sites (brownfields) are buildable.
5. **Easter eggs:** the visitor walks in on Dunajska and out to the south; the bells are on the Stolnica;
   »cviček« stays.
6. **Levers:** the holiday is »Praznik mesta« on Prešernov trg, the meeting is »Zbor četrtne skupnosti«,
   the contest and »Glejte …« point at Maribor.

### Done after the cut-over (`feature/city-stories`)

- **Phase 7, story chains:** a choice can queue the next card (`next: { id, in }`); openers are `once`,
  later steps `chain` (`content/stories.js`). Four chains: the fictional long-time mayor **Ferdo
  Betonik** (name in one constant, change it there), the »free« hall by Večni Beton d.o.o., the
  »temporary« ticket container, and the Maribor rivalry.
- **City dilemmas** (`content/cityDilemmas.js`): tourist flats, a garage under a square, music by the
  river, a cultural society, a startup in Moste, the dragon rebrand, a student dorm, swimming in the
  Ljubljanica, the marathon (every October), the cousin's annex, a kiosk on Tromostovje, smart lights.
  Cards can name their district (`districtName`). The village cards stay in the pool.
- **Debt** (`debt.js`, `CONFIG.debt`): 2 % monthly interest on a negative budget (a line in the
  expenses), −1 happiness a month while in the red, and after 3 months below −50.000 € the state's
  forced administration calls early elections (»DOLG · n/3« badge next to the budget).
- **Districts with a character** (`content/districts.js`, `districts.js`): each wants one service
  (+0,6/month once it has it, +8 when it finally gets it, otherwise it complains in the news), likes
  and hates some projects (±6 when finished, shown as 👍/👎 in the projects panel), and has its own
  tax sensitivity and envy rate.

- **Building sites that matter:** street projects disturb every district along the street (`affects`);
  a building site may get a protest on the map (likelier when districts hate the project; ignored, the
  works stop a month); every finished project gets a ribbon-cutting event, and if the mayor misses it,
  Betonik cuts the ribbon (`CONFIG.projects`, `siteProtest` and `opening` in `mapEvents.js`).

- **Street life** (`streetLife.js`, `CONFIG.streetLife`): cyclists' protests (a column riding a street;
  a promise of bike lanes comes back after 6 months if they aren't started), Metelkova (a hand-made
  landmark, concert nights, a noise card, a chain where Večni Beton wants the plot), the Dragons'
  graffiti (an ignored tag stays on the wall and spoils the district until cleaned in »V četrti«; more
  after a derby; a legal wall or zero tolerance), a dragon mural once Stožice is done, and Kralji
  ulice (a seller on Prešernov trg, a winter shelter card, an interview chain). The user chose: the fans
  are just »Dragonsi«, Kralji ulice keep their real name and appear only in a good light.
- **Projects easier to find:** yellow taped-off plots, clickable pins (opens the panel at that card),
  a 📍 button that flies the camera there, and planned street routes while the panel is open.
- **Shorter waits:** build times × 0.75; big sites have three stages (dig, frame, topping-out) and grow
  visibly; stage 2 brings a problem card (Roman wall, wartime bomb, overtime, groundwater), stage 3 a
  topping-out party; night shifts and an overtime annex hurry a site; an opening within 6 months of the
  election counts twice; six small projects (1–2 months) between the big ones; ⏩ runs until the next
  card or event.

- **Election campaign** (`campaign.js`, `content/campaign.js`, `CONFIG.campaign`): when the campaign
  starts the mayor picks up to three promises (tax, no debt, a project, a district's wish, a clean city);
  tax and debt break at once, the rest are judged at the next campaign. Every campaign month the opponent
  attacks the mayor's weak spot; the month before the vote there's a three-question TV debate
  (honest / populist / attack).
- **Balance simulator:** `node scripts/balance-sim.mjs` plays passive, weak and active bots (options:
  `--seeds`, `--months`, `--players`, `--tune`, `--trace`). Mood retuned with it: envy settles near 40
  instead of climbing to 70.
- **»Večernik«** (the user's name for the fictional paper): the ticker alternates the paper's headlines
  about the city right now (`headlines.js`, `content/vecernik.js`: building sites and delays, waiting
  districts, graffiti, debt, tax, affair, promises, polls during the campaign, Betonik's column, Maribor)
  with the shuffled filler stories.

- **Lighter rendering** (PR #13): capped at 30 fps, pixel ratio 1, the shadow map is redrawn only when
  the view or the world changes (`World.version`), moving figures don't cast shadows.
- **Turbofolk** (PR #15): a second synthesised soundtrack (`audio/turbofolk.js`) next to the polka,
  chosen with the 🎵 style button (`music.js` `STYLES`, `setStyle`; tempo in `CONFIG.audio.turboTempo`).

### PR history (Ljubljana era)

| PR | Branch | What |
|---|---|---|
| #9 | `ljubljana` | Ljubljana replaces the village; real geometry, projects, city events, levers |
| #10 | `feature/city-stories` | story chains, debt, district characters, street life, staged building sites, zoom to cursor |
| #11 | `feature/street-routes` | planned street routes always visible (dashed) |
| #12 | `feature/balance` | a city that can afford its projects; moods that don't collapse |
| #13 | `feature/campaign` | election campaign (promises, attacks, TV debate), balance simulator, lighter rendering |
| #14 | `feature/vecernik` | the ticker becomes »Večernik« and writes about the city |
| #15 | `feature/turbofolk` | turbofolk as a second soundtrack |

### Next

**Done on `feature/project-models` (not merged yet):** finished projects are real buildings
(`render/projectModels.js`, used by `render/projects.js`): Stožice a shopping centre with a glass front,
skylights, a cinema wing and a parking lot full of cars; C0 a treatment plant with round clarifiers,
aeration basins and egg-shaped digesters; the station a glass barrel vault with ribs, a hall and a clock
tower; Rog a brick U round an atrium with a sawtooth roof, murals and the chimney; Kolizej two banded glass
towers on a podium; Tobačna courtyard blocks behind the old brick hall and its chimney (own visual
`tobacna`); Šmartinsko a quarter of courtyard blocks with a park; non-profit housing slab blocks with
balcony bands and a playground. A finished tram gets poles, an overhead wire, stops and trams along the
real line; a car-free Slovenska gets trees, benches and lamps. ~12k triangles for all sites, ~15k for the
street furniture, one mesh per material. Checked headless (every model fits its plot); not yet looked at
in a browser.

**Agreed order after this:** closer elections and the tutorial update (one small polish branch), then
end-of-term titles and a score.

**Proposed, not chosen yet:**

- **Elections are one-sided** (about 95 % or 0 %): soften the vote so close races happen. *(next)*
- **District councils:** each district's council meets, asks, threatens, can block a project.
- **End of term titles and score:** a final title (»Betonski župan«, »Kralj krožišč« …) and a score to beat. *(after that)*
- **Scenarios:** short starts with a goal (EU money before the deadline, a city in forced administration …).
- **Tutorial update:** the guide still describes older mechanics (no campaign, Večernik, quick projects). *(next)*
- **More Večernik filler** about the city itself; pins for quick projects.
- **More city buildings** from §5 (tram stop, park-and-ride).
- **Further performance work** if the laptop still runs hot (instancing the remaining models, fewer
  draw calls, pausing rendering when nothing moves).
- Phone layout (long-standing backlog).

### Known issues

- Checked only in headless Chrome so far; a play-through on a real laptop GPU is still due.
- Figures and the mayor's buildings are oversized next to the real buildings (deliberate game tokens for now).
- Passive players riot around months 18–24 (intended); weak players have mixed results.
- The stray untracked `ljubljana.md` in the repo root (a copy of a memory note) can be deleted.

---

## 1. Goal

The game gets **one map: Ljubljana**. The village (»Vas«, the fictional municipality the player names)
is **removed completely**: its map, its hamlets, the naming screen and its village-only content. There
is no map choice and no second map.

Ljubljana is a **recognisable caricature**: the real street layout, the river, the hills and the
famous landmarks in the game's low-poly isometric 3D style, at a reduced scale. The real city
districts (*četrtne skupnosti*) replace the village quarters, so the game's core mechanic, districts
envying each other, carries over naturally.

### Locked decisions (don't reopen these)

| Topic | Decision |
|---|---|
| Village | **Removed.** Ljubljana is the only map. No map-definition layer for several maps, and no migration of old village saves. |
| Realism | **Real layout and recognisable landmarks**, simplified everything else. Not 1:1 scale. |
| Look | The same **2.5D isometric 3D** engine (rotate, zoom, shadows, seasons, snow). The city gets **real height**: castle hill, Rožnik, Golovec, and the Ljubljanica in a lowered river bed with bridges. |
| Name | Fixed: »Mestna občina Ljubljana«. The player no longer names the municipality. |
| Real people | **Fictional characters only.** The long-time city mayor and his "affairs" are a fictional archetype with a made-up name. No real person's name or likeness, and no real allegations presented as fact (see §9). |
| Brands | Real **public landmarks** keep their real names (Grad, Tromostovje, Nebotičnik, NUK, Stožice …). **Company and brand names** (shopping centres, firms) get fictional names. |
| Releases | `main` keeps the village game live until Ljubljana is playable. All work up to the cut-over goes to the **`ljubljana` integration branch** (§5). |

---

## 2. Project rules (apply in every session)

- Code comments and identifiers in **English**; all player-facing text in **Slovenian**. Talk to the user in English.
- **Branches:** phase branches are `feature/ljubljana-<phase>`, branched from and PR'd into the
  `ljubljana` integration branch, until the cut-over (phase 6). After that, the usual flow:
  `feature/<description>` → `main`. `main` is the release and deploys to GitHub Pages. Commit or open
  a PR **only when the user asks**. End commit messages and PR bodies with the attribution lines the
  session gives you.
- **Short player-facing text:** one short sentence plus numbers with emoji. No explanations of formulas.
- **Verification is scaled to the change:** text or CSS tweaks → `npm run build`; game logic →
  `npm test`; big UI or visual changes → a browser check. Run the full `npm test` before a commit or PR.
- **Be token-efficient:** grep before reading, read only the parts of files you need.
- Stack: Vite 6, vanilla ES modules, three.js 0.170. Tests use Node's runner (`npm test`), with
  seeded `Math.random` in `tests/helpers.js`. In dev, `window.__obcina = { game, view }`.

---

## 3. How the code is organised today

- `src/game/`: pure game logic, no DOM or three.js. `game.js` holds the `Game` class (an event
  emitter) and `createState()`. All tunable numbers are in `src/config.js`, and all Slovenian texts in
  `src/game/texts.js` and `src/game/content/*.js` (dilemma cards, wishes, upgrades).
- `src/render/`: three.js. `scene.js` (`MapView`) owns `world.js` (ground, tiles, plots),
  `models.js` (every low-poly model), `scenery.js` (decoration, corner landmarks, hills and mountains),
  `merge.js` (bakes static meshes into one mesh per material), `citizens.js`, `vehicles.js`,
  `effects.js`, `labels.js`, `overlay.js`, `camera.js` and `coords.js`.
- `src/ui/`: HTML interface (top bar, icon side bar with fly-out menus, tutorial, popups, reports).
- The map is a **flat grid** of tiles `{ type, variant, build?, upgrades? }` in `state.grid`, indexed
  by `idx(x, y) = y * SIZE + x`.

### What is hard-wired to the village (all of it goes or gets replaced)

`src/game/map.js` defines: `SIZE = 32`, `HALF`, `CORE`, `CORE_SIZE`, `PLOT_SIZE`, `DISTRICTS` (4
quarters + 8 hamlets), `PLOTS`, `inCore`, `plotAt`, `districtOf`, `isOwned`, `activeDistricts`,
`districtCenter`, `oppositeOf`, `createGrid()` (the village layout) and `migrateGrid()`.

Users of the size/core/plot constants (count in brackets):
`game/{citizens 3, construction 5, dilemmas 3, effects 5, envy 2, hamlets 3, levers 6, mapEvents 3,
partyIncidents 2, population 5, roads 5, save 2, services 3, stats 3, unrest 4, upgrades 3, wishes 3}`,
`render/{citizens 5, coords 3, effects 5, krpan 4, labels 3, overlay 2, vehicles 2, world 18}`,
`tests/{balance 3, hamlets 12, helpers 3, roads 2, rules 2}`.

Users of `DISTRICTS` directly (not only through `districtOf`): `main.js`, `ui/{citizenPopup,
buildingPanel, help}.js`, `render/labels.js`, `game/{building, population, dilemmas, wishes, unrest,
upgrades, hamlets, services, levers}.js`.

Other village-specific parts:

- **Hamlets / buying land:** `game/hamlets.js`, `CONFIG.hamlets`, the NA PRODAJ plots in `world.js`,
  `labels.js` and `overlay.js`, the hamlet tooltip and buy flow in `main.js`, the support sample that
  grows per hamlet (`config.js`, `elections.js`, `citizens.js`), `tests/hamlets.test.js`.
- **Naming the municipality:** `municipality.js` (`NAME_SUGGESTIONS` and the naming card). The
  `{obcina}` text placeholders stay and are filled with the fixed name.
- **Envy** (`envy.js`): ×1.3 for the `oppositeOf` quarter.
- **Roads** (`roads.js`): a flood fill from the main core roads.
- **Protests** gather on the central crossroads: `PROTEST_CENTER` / `randomProtestSpot` in
  `render/citizens.js`, `PROTEST_ZONE` in `render/vehicles.js`.
- **The visitor with the mare** (`render/krpan.js`) walks down the pavement of column 15.
- **World / scenery:** the 4 quarter ground plates, dashed borders, forest corners, the 4 corner
  landmarks (`buildLandmarks`), the ring of hills sized for radius ≈ 16.
- **Camera:** `PAN_LIMIT = 18`, start azimuth `5π/4`.
- **Coordinates / picking:** tile centre = `(x − SIZE/2 + 0.5, 0, y − SIZE/2 + 0.5)`, everything at
  y = 0, and clicks raycast against a flat ground plane (`scene.js`).
- **Saves:** `SAVE_VERSION = 1`, `migrateGrid` for 16×16 saves.
- **Start:** `startPopulation()` assumes 20 houses; 25 named citizens in 4 quarters.
- **Village buildings and content:** `vineyard` (harvest, party bonus), `cemetery`, the church
  (bell easter egg), the »cviček« easter egg, village-flavoured texts, dilemmas, wishes, news, the
  tutorial, and levers such as *gasilsko tekmovanje* and *zbor krajanov*.

---

## 4. Target architecture

### 4.1 One map, read from data

No map-definition layer for several maps. `src/game/map.js` becomes the **Ljubljana map module**: it
loads the baked `src/maps/ljubljana.data.json` (bundled by Vite) and exports:

- `W`, `H` (grid size, not necessarily square), `idx`, `inBounds`, `districtOf`, `isWalkable`
- `DISTRICTS`: `[{ id, name, loc, from, rivals: [ids], center: {x, y} }]` from the data
- `isOwned(state, x, y)`: inside the city limits (and, with expansion, bought brownfields/edges)
- `createGrid()`: the starting tiles from the data
- `PROTEST_SPOTS`, `VISITOR_PATH`, `CAMERA` defaults: hand-picked in `src/maps/ljubljana.js`

Keep `idx`, `inBounds` and `districtOf` cheap (they run in hot loops): `districtOf` reads a
precomputed `Int8Array` of district ids. **Tests** use a small hand-made fixture map
(`tests/fixtures/mini-map.json`, ~20×14 with a river, a bridge, a park, a landmark and 3 districts),
loaded through a `loadMap(data)` function, so game-logic tests don't depend on the big baked file.
A few tests check the real data (§7).

### 4.2 Saves

- Bump `SAVE_VERSION` to 2. Version-1 (village) saves are **not migrated**: `deserialize` returns
  null and the game shows a one-line toast that the old village game can't be continued, then starts a
  new one. Remove `migrateGrid`.
- **Save only the difference** from the baked map: `{ i, tile }` for every tile whose type, build or
  upgrades differ from `createGrid()`. On load, rebuild the grid from the data and apply the diff.
  This keeps the save small (the grid has ~5,000 tiles, most of them never change).

### 4.3 Envy between districts

Replace `oppositeOf` with **rivals**. Each district lists the districts that are *especially* envious
of it (multiplier `CONFIG.envy.rivalMultiplier`, default 1.3). The table is hand-made (phase 5).

### 4.4 New tile types and height

| Type | Buildable | Walkable | Notes |
|---|---|---|---|
| `water` | no | no | the Ljubljanica, Gruberjev kanal, the Sava if inside the box |
| `bridge` | no | yes | a road over water. Counts as road for `roads.js`, citizens and vehicles. Named bridges get special models. |
| `park` | no | no | Tivoli, Zvezda, Rožnik woods. Decorated with trees. |
| `landmark` | no | no | `tile.landmark = '<id>'`. **Multi-tile footprints**: the anchor tile carries the model, the others say `landmarkPart: '<id>'`. Can't be demolished and doesn't burn. |
| `urban` | no | no | the existing city fabric, drawn as blocks in a style (`old`, `plecnik`, `block`, `panel`, `villa`, `industrial`). Has residents, so it counts towards population and taxes. |
| `brownfield` | yes | no | real undeveloped sites (Rog, Kolizej, the station area, Šmartinska …). Works like `grass`, drawn as a fenced wasteland. |

Every tile gets a **height** `tile.h` (steps of 0.25 world units, default 0). Hills are not buildable
unless allowed; water sits at `h = −0.3`. Picking raycasts against the terrain mesh; citizens and
vehicles use `tile.h` for their y position.

### 4.5 Rendering a big map

About **72×72 = 5,184 tiles**, five times today's grid:

- **Chunking:** merge static tiles per 16×16 chunk with `mergeByMaterial`; rebuild only the chunk of a
  changed tile. Buildings that change (upgrades, construction) keep their own meshes.
- **Instancing** (`THREE.InstancedMesh`) for `urban` blocks, trees and street lamps.
- **Budget:** under about 800 draw calls at the default zoom (`renderer.info.render.calls`).
- Camera pan limit, zoom range and the sun's shadow camera fit the map (a shadow camera that follows
  the view target is fine).
- Game logic loops over the whole grid (`working()`, population, roads) are fine at this size, but
  avoid calling them per tile inside another grid loop.

---

## 5. Phases

```
main ──────────────────────────────────────────────── (village stays live) ──┬── phases 7+ as usual
  └── ljubljana ── 1 data ── 2 design ── 3 engine ── 4 visuals ── 5 gameplay ── 6 cut-over ┘
```

Every phase lists its **branch**, **steps**, and when it is **done**. Phase branches are created from
`ljubljana` and PR'd into it. The game on `ljubljana` may be ugly or partly broken between phases 3
and 5, but `npm test` stays green on every PR.

### Phase 1: map data (a script that bakes the map)

**Branch:** `feature/ljubljana-data` · **Effort:** about 2 sessions · touches no game code

The script runs **once, by hand**, and its output is committed. The game never downloads map data.

1. `scripts/ljubljana/fetch.mjs` downloads an **OpenStreetMap** extract through the Overpass API for
   the area inside the ring road plus a margin (about lat 46.015–46.095, lon 14.445–14.575; adjust it).
   It caches the raw JSON in `scripts/ljubljana/raw/` (in `.gitignore`). Generic User-Agent, without
   the user's details.
2. `scripts/ljubljana/bake.mjs` writes `src/maps/ljubljana.data.json`:
   - **Projection:** equirectangular around Prešernov trg (≈ 46.0514 N, 14.5060 E). Tile ≈ 120–130 m,
     so the area fits **about 72×72 tiles**.
   - **Roads:** only `motorway`/`trunk`/`primary`/`secondary`, plus `tertiary` in the centre. Snap to the
     dominant axis per segment and merge parallel tiles (no diagonal staircases). The ring road is the
     outline. Slovenska, Dunajska, Celovška, Tržaška, Zaloška and Šmartinska must be recognisable.
   - **Water** → `water`; every road over water → `bridge`.
   - **Parks:** Tivoli, Rožnik, Golovec, Zvezda, Šišenski hrib → `park`.
   - **Heights:** a hand-made list (castle hill highest, h ≈ 1.5; Rožnik/Šišenski hrib; Golovec), each
     with a centre, radius and peak, smooth falloff.
   - **Districts:** the official *četrtne skupnosti* (OSM admin boundaries; check the tags),
     point-in-polygon on each tile centre. 17 exist: Bežigrad, Center, Črnuče, Dravlje, Golovec,
     Jarše, Moste, Polje, Posavje, Rožnik, Rudnik, Sostro, Šentvid, Šiška, Šmarna gora, Trnovo, Vič.
     Districts with under ~15 tiles in the box merge into a neighbour; list merges in the PR.
     Also write each district's centre tile.
   - **City fabric:** building density per tile and a style from location and tags. Dense tiles become
     `urban` with a `households` estimate.
   - **Landmarks:** hand-written `scripts/ljubljana/landmarks.json` with
     `{ id, name, lat, lon, footprint: [w, h] }` (§6), placed onto tiles.
   - **Brownfields:** a hand-written list of real redevelopment sites → `brownfield`.
3. A standalone **debug viewer** `scripts/ljubljana/preview.html` (not part of the game) draws the JSON
   as coloured tiles by type and by district, so the result can be checked before the engine reads it.
4. **Licence:** the JSON is derived from OSM, so it's under the **ODbL**. Put a `LICENSE-DATA.md` (or a
   note in `src/maps/README.md`) next to it; the in-game credit comes in phase 3.

**Done when:** the JSON exists and is under about 300 KB; the preview shows a recognisable river, ring
road and main streets; the bake is deterministic (same input, same output).

### Phase 2: design decisions (a conversation, no code)

**Branch:** none (update this document on `ljubljana`) · **Effort:** 1 short session · can run in parallel with phase 1

Settle these with the user and write the answers into §4 and phase 5:

1. **Scale model.** Population will be in the hundreds of thousands, but the player builds single
   tiles. Recommended: services work **per district** (coverage = capacity ÷ district households),
   and one built tile stands for a whole facility, not a building. Numbers are shown rounded
   (»👥 285.400«).
2. **District UI for ~17 districts:** labels at different zoom levels, the envy display, the month
   report, the »random district« in dilemma cards.
3. **Named citizens:** about 2 per district (~34)? Who are they (types, not real people)?
4. **Building list:** which village buildings stay (`house` → `flats`?, `firehouse`, `hall`, `inn`,
   `factory`, `shop`, schools, …), which go (`vineyard`, `cemetery`, `church` as buildable), and which
   city buildings are new (tram stop, bike-share, park-and-ride, parking garage, social housing,
   apartment rentals …).
5. **Expansion:** replaces hamlets. Brownfields to redevelop, map edges to buy, or both?
6. **Easter eggs:** the visitor with the mare (keep, new path along Slovenska?), »cviček« (replace?),
   the church bell (move to the Stolnica?).
7. **Village-only levers** (*gasilsko tekmovanje*, *zbor krajanov*, *praznik*): city versions or new ones.

**Done when:** every question above has an answer in this document.

### Phase 3: engine switch-over (remove the village)

**Branch:** `feature/ljubljana-engine` · **Effort:** 2–3 sessions (3a game logic, 3b rendering basics)

**3a — game logic**
1. Rewrite `map.js` as in §4.1 (with `loadMap(data)`), and add `src/maps/ljubljana.js` (protest spots,
   visitor path, camera defaults). Replace every use listed in §3 (`SIZE` → `W`/`H`, district centres
   from data, `oppositeOf` → rivals).
2. **Delete the village:** `createGrid` village layout, `PLOTS`, `migrateGrid`, `hamlets.js`,
   `CONFIG.hamlets`, the per-hamlet support sample, the naming card and `NAME_SUGGESTIONS` (the
   `{obcina}` placeholders get the fixed name), `tests/hamlets.test.js`.
3. New tile types in logic (§4.4): `bridge` counts as road, `landmark`/`park`/`water` can't be built on,
   demolished or burned, `urban` counts towards population and taxes, `brownfield` is buildable.
4. Saves as in §4.2 (version 2, diff saves, toast for old saves).
5. Tests run on the fixture map; rewrite the village-specific tests (`rules`, `roads`, `balance`,
   `population`, `village`); add a test that a version-1 save is rejected cleanly.

**3b — rendering basics** (enough to play, not pretty yet)
1. `coords.js` for `W×H`; `world.js` draws every tile type with simple flat models; no village ground
   plates, forest corners, plots or corner landmarks.
2. Camera limits and start view from `src/maps/ljubljana.js`; protest spots and the visitor's path
   from the map; `scenery.js` hill ring removed or resized.
3. Chunked merging (§4.5) already here, because the first render of 5,000 tiles needs it.

**Done when:** `npm test` is green; the game starts on Ljubljana, a month can be played, buildings can
be built on brownfields, and no file uses `SIZE`, `HALF`, `CORE`, `PLOTS`, `oppositeOf` or `hamlet`.

### Phase 4: Ljubljana visuals

**Branch:** `feature/ljubljana-visuals` · **Effort:** 3–4 sessions (4a terrain/river/city fabric, 4b landmarks)

1. Terrain heightfield, picking on terrain, citizens and vehicles on height (§4.4).
2. The river: a lowered bed, a water surface, embankments, willow trees, and bridges.
3. The city fabric: `urban` tiles drawn with **InstancedMesh** blocks in the six styles, roof colours
   per style; seasonal and snow colours keep working (use materials from `material()`).
4. Landmark models (§6) in `src/render/landmarks.js`, same low-poly style as `models.js` (boxes,
   cylinders, cones, extrusions; no external assets).
5. Parks: tree clusters from the existing `tree()` helper, instanced.
6. Scenery outside the map: Šmarna gora to the north, the Polhograjci hills, the Kamnik Alps far to
   the north-east (reuse `scenery.js` helpers).
7. Performance (§4.5): instancing, draw-call budget, shadow camera.
8. The »© OpenStreetMap contributors« credit in the game (e.g. under the Vodič button).

**Done when:** a default-view screenshot is recognisably Ljubljana (castle on the hill above the
river, Tromostovje, Nebotičnik) and it runs smoothly on a laptop GPU.

### Phase 5: city gameplay and content

**Branch:** `feature/ljubljana-gameplay` · **Effort:** 3–4 sessions (5a rules, 5b content rewrite)

**5a — rules** (following the phase 2 answers)
1. **Scale:** households per `urban` tile by style; tax, income and costs scaled in `config.js`.
   Services per district if decided so.
2. **Named citizens** per district; envy and support work as now.
3. **Rivals table**, for example: Center is envied by everyone; Šiška ↔ Bežigrad; Moste/Polje
   (Fužine) ↔ Center; Vič ↔ Rožnik; Črnuče/Šentvid feel forgotten.
4. **Buildings:** remove the dropped ones, add the new city ones (checklist in §8).
5. **Expansion** as decided (brownfield redevelopment, edges).
6. **Live map events** for a city: tourists blocking Tromostovje, a demonstration, a pothole on
   Slovenska, a bear on Golovec (keep it, it's Slovenia), a TV crew.
7. Tests in `tests/ljubljana.test.js` and the balance test (§7).

**5b — content rewrite**
1. Go through `texts.js`, `content/{dilemmas,wishes,upgrades}.js`, the news deck, party incidents,
   levers and easter eggs: keep what is generic, rewrite village flavour for the city, drop the rest.
2. The tutorial (`ui/tutorial.js`): new texts, no hamlet step; check that every target still exists.
3. `ui/help.js` building descriptions.

**Done when:** a full term in Ljubljana can be played and won or lost; the balance check passes; no
player-facing text mentions the village, hamlets or naming the municipality.

### Phase 6: cut-over to `main`

**Branch:** PR `ljubljana` → `main` · **Effort:** 1 session

- A browser pass of the whole game: new game, tutorial, a full term, save and reload, old village
  save → toast.
- Performance on a weak laptop and the first-paint time (the JSON is bundled; check the bundle size).
- README: Ljubljana, the OSM attribution and ODbL note, how to re-run the bake script.
- Merge to `main` (this deploys to GitHub Pages and replaces the village for players).

### Phase 7: the city mayor's story chains (after the cut-over, normal flow)

**Branch:** `feature/story-chains` from `main` · **Effort:** about 2 sessions

1. **Story-chain system:** a chain is a list of dilemma steps; a choice can set flags and schedule the
   next step after N months. Build it on the existing dilemma cards and scheduled effects
   (`dilemmas.js`, `effects.js`).
2. **The fictional long-time city mayor:** a made-up name (agree on it with the user), shown as the
   previous mayor, a rival and a "mentor" at once. He satirises *general patterns* of big-city
   politics: the stadium deal, a friendly construction company, "the city is a building site", the
   eternal re-election, the never-finished train station, the »temporary« solution that lasts 15 years.
3. 4–6 chains of 3–5 steps, with fictional companies and people, Ljubljana places, and the game's
   tone (dry, ironic, one-sentence results).

**Done when:** every chain can be played through on both branches of each choice, and the content test
checks that every chain step resolves cleanly.

### Phase 8: polish (normal flow)

- Balance tuning after playing; a Ljubljana news ticker list.
- Nice-to-have landmarks (§6).

---

## 6. Landmark list (first draft, refine in phases 1 and 4)

Must-have (the city is recognised by these):

| id | Landmark | Notes for the model |
|---|---|---|
| `grad` | Ljubljanski grad | on the castle hill: the walls, the tower with the flag, the funicular as a thin line |
| `tromostovje` | Tromostovje | three bridges fanning out over the river, white balustrades |
| `presernov` | Prešernov trg + Frančiškanska cerkev | a pink church façade, a small statue on the square |
| `zmajski` | Zmajski most | a bridge with four green dragons (simple shapes) |
| `neboticnik` | Nebotičnik | a tall pale tower with a stepped top |
| `nuk` | NUK | a brick and stone pattern block (Plečnik) |
| `stolnica` | Stolnica | a green dome and two towers |
| `trznica` | Plečnikova tržnica | a long colonnade along the river |
| `parlament` | Parliament | a square block with a sculpted entrance |
| `tivoli` | Tivoli castle + park | a small white castle, a promenade |
| `stozice` | Stožice | a stadium bowl plus a round arena |
| `postaja` | Train and bus station | long platforms, tracks crossing the map east to west |
| `fuzine` | Fužine castle + panel blocks | a castle by the river and tall block slabs |
| `rog` | Rog | a factory hall (a brownfield in the game) |
| `kolizej` | Kolizej | a brownfield / new towers |
| `smartinska` | Shopping halls (fictional name) | big flat halls and parking |
| `zale` | Žale | Plečnik's gate and a cemetery (the city's cemetery) |

Nice to have: Cankarjev dom, Križanke, Kongresni trg, Trnovska cerkev, Šuštarski / Mesarski most,
Zoo on Rožnik, the Opera.

---

## 7. Testing and balance

- Game-logic tests run on the fixture map (§4.1), so they stay small and fast.
- Tests on the real data: the castle is in Center, Stožice in Bežigrad; every district has at least one
  road tile; every landmark tile is inside the grid; bridges connect roads on both banks.
- Rules: rivals, bridges count as roads, landmarks can't be demolished or burned, a version-1 save is
  rejected, a diff save round-trips.
- `tests/balance.test.js` (the active and passive bot) on Ljubljana: an active player should usually
  win the first election, a passive one usually not.

---

## 8. Checklist: adding a building

`config.js` (buildings, demolish.effects, construction.months/ribbonPropaganda) ·
`texts.js` (BUILDINGS, TOOL_INFO, BUILD_NEWS, BUILDING_GENITIVE, NO_ROAD, BURN_NEWS) ·
`construction.js` (GENITIVE) · `building.js` (BUILD_TOOLS, `toolBlocked` if it has a condition) ·
`roads.js` (NEEDS_ROAD) · `unrest.js` (BURNABLE) · `render/models.js` (builder + BUILDERS + upgrade
decor) · `content/upgrades.js` (2 upgrades) · `ui/help.js` (BUILDING_DESC) · `ui/sidebar.js`
(BUILD_MENUS) · special monthly rules in `game/services.js` · tests in `tests/services.test.js`.
Removing a building means going through the same list.

---

## 9. Content guidelines (satire with real places, fictional people)

- **Fictional people only.** The mayor, his deputies, contractors and journalists all have made-up
  names, and none is a thinly disguised real person (no real surnames, no recognisable nicknames, no
  real biographies).
- **No real allegations.** Satirise *types* of situations everyone knows (a stadium deal, the cousin's
  firm, a permanent construction site), not specific real cases, investigations or court proceedings.
- **Real places are fine:** streets, bridges, districts and landmarks keep their real names.
- **No real companies:** shopping centres, construction firms and media get fictional names.
- **The tone** stays the game's: dry, ironic, short, never hateful. Mock power and bureaucracy, not
  ordinary people, ethnic groups or minorities.

---

## 10. Starting prompt for a phase session

```
Read docs/ljubljana-plan.md. We're doing phase <N> (<name>). Create the branch from §5 (from the
`ljubljana` integration branch, unless the phase says otherwise), follow the project rules in §2, and
only work on this phase. Start by grepping the files listed for this phase, then tell me your short
plan before changing code.
```
