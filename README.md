# spodnja-lusa

Prototype of a satirical Slovenian municipality simulation (see `SPEC.md`), set in Ljubljana.
All people in the game are fictional; real places keep their names, companies get made-up ones.

```bash
npm install && npm run dev   # play locally
npm test                     # game logic, content and balance tests (Node's built-in runner)
```

The game saves itself in the browser (localStorage) every month and when the tab is closed.

## Map

Ljubljana inside the ring road, drawn from real OpenStreetMap geometry: the Ljubljanica, every street,
the main rail lines, parks, woods and ~31.000 buildings at their real heights. Underneath lies an
invisible game grid of 60 m tiles (167×148) that decides where the mayor can build. Both are baked once
and committed; the game never downloads map data:

```bash
node scripts/ljubljana/fetch.mjs   # downloads OSM layers into scripts/ljubljana/raw/ (git-ignored)
node scripts/ljubljana/bake.mjs    # writes src/maps/ljubljana.data.json (grid) and public/maps/ljubljana.geo.json (geometry)
```

`scripts/ljubljana/places.mjs` holds the hand-made parts (hills, landmarks, redevelopment sites,
district names and rivals). Open `/scripts/ljubljana/preview.html` on the dev server to see the
baked grid. Map data © OpenStreetMap contributors, available under the ODbL (see
`src/maps/README.md`).

## Structure

```
src/
  config.js        CONFIG – every tunable number (balance lives here)
  main.js          wires game ↔ render ↔ UI, main loop
  game/            pure game logic, no Three.js / DOM
    game.js        Game facade + events (tile, state, news, snow, party-*, month, config)
    map.js         the Ljubljana grid from the baked data: districts, rivals, heights, landmarks
    citizens.js    named citizens (two per district), characters, thought selection
    building.js    build/demolish rules, preview forecast
    envy.js        the envy mechanic
    levers.js      the mayor's five levers
    month.js       monthly turn + report
    unrest.js      protests and riots driven by the affair risk
    effects.js     generic effects (used by dilemmas and wishes), modifiers, delayed consequences
    dilemmas.js    picking and resolving dilemma cards
    wishes.js      citizens' wishes: spawn, pay/build, expire
    elections.js   campaign, vote, recount, epilogue
    envelopes.js   loyalty envelopes (secret account)
    seasons.js     seasons from the month
    mapEvents.js   live map events (bear, tractor, wedding, fire, journalist)
    taxes.js       household tax set by the player: money vs. mood
    population.js  residents of the existing city + new housing, tax households
    kpk.js         anti-corruption investigation trigger (the card is in content/dilemmas.js)
    construction.js  scaffolding and ribbon-cutting openings
    upgrades.js    building upgrades (content in content/upgrades.js)
    mayor.js       the mayor in person: handshakes, listening
    save.js        save/load (JSON snapshot; the grid as changes from the baked map)
    content/       dilemma cards and wishes (Slovenian text)
    stats.js       mood, support, averages, income/expenses
    texts.js       all Slovenian in-game text
  render/          Three.js (orthographic isometric camera)
    scene.js       MapView: renderer, lights, picking, glue
    camera.js      zoom / pan / 90° rotation
    models.js      low-poly models from primitives
    world.js       terrain, hand-made landmarks, the mayor's tiles in merged chunks, surrounding hills
    geoLayer.js    the real city from geometry: buildings, streets, river, rail, parks and woods
    city.js        brownfield tiles
    landmarks.js   Ljubljana's landmarks (castle, Tromostovje, Nebotičnik …)
    krpan.js       the rare visitor with his mare (easter egg)
    citizens.js    walking figures (road pathing, party dancing)
    preview.js     ghost model for construction preview
    overlay.js     envy map
    effects.js     snow, party lights and notes
    labels.js      HTML district labels, thought bubbles, event marker
    mapEvents.js   animated actors for live map events
    mayor.js       the mayor walking on the map (click to walk, follows targets)
  audio/          everything synthesised with Web Audio (no audio files)
    music.js       original polka (minor key during riots)
    sfx.js         sound effects and protest/riot ambience
    context.js     shared audio context
  ui/              HTML interface (top bar, sidebar with tax control, ticker, citizen popup, building panel, report)
  maps/            ljubljana.data.json (baked) and ljubljana.js (hand-picked spots)
scripts/ljubljana/ OSM fetch + bake scripts, hand-made place lists, bake preview
tests/             node --test suites (rules, levers, unrest/elections, no-confidence, kpk, content, save/seasons, map events, taxes, village, party, population, services, roads, balance)
```

In dev mode `window.__obcina` exposes `{ game, view }` for debugging.
