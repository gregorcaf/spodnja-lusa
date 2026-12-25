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

## How it plays

The mayor of Ljubljana starts real **projects** on real plots and streets (Stožice, kanal C0, the new
station, Rog, Kolizej, Tobačna, the tram, a car-free Slovenska …) through a public tender or the
cousin's firm, orders **services** per district, and steers the city's mood with taxes and levers.
Districts envy each other, each has its own character, and the city reacts through dilemma cards,
story chains (ex-mayor Ferdo Betonik), live map events, street life and the »Večernik« news ticker.
Debt brings interest and, deep in the red, forced administration; every four years there's an
election campaign with promises, attacks and a TV debate. Music: synthesised polka or turbofolk.

Current status, PR history and the next proposed features: `docs/ljubljana-plan.md` §0.
`SPEC.md` is the original prototype brief (the village version) and is kept for history.

## Balance simulator

```bash
node scripts/balance-sim.mjs --seeds 6 --months 96 --players passive,weak,active
node scripts/balance-sim.mjs --tune '{"economy.baseIncome":15000}' --players weak --months 24 --trace 1
```

Bots play the game headless and print money, mood, support and election results.

## Structure

```
src/
  config.js        CONFIG – every tunable number (balance lives here)
  main.js          wires game ↔ render ↔ UI, main loop (capped at 30 fps)
  game/            pure game logic, no Three.js / DOM
    game.js        Game facade + events (tile, state, news, snow, party-*, month, config)
    events.js      tiny event emitter
    map.js         the Ljubljana grid from the baked data: districts, rivals, heights, landmarks
    municipality.js  the city's name and its grammatical cases in texts
    projects.js    big projects on real plots/streets (tender or cousin), stages, speed-ups, services
    districts.js   districts with a character: wanted service, liked/hated projects, sensitivities
    streetLife.js  cyclists' promise, Dragonsi graffiti, derby nights
    debt.js        interest, grumbling and forced administration
    campaign.js    election campaign: promises, opponent attacks, TV debate
    headlines.js   »Večernik« headlines about the city right now
    newsDeck.js    shuffled filler news, alternating with Večernik headlines
    citizens.js    named citizens (two per district), characters, thought selection
    building.js    build/demolish rules, preview forecast (tile tools; used by logic and tests)
    roads.js       road access to the main network
    services.js    public buildings with their own rules
    education.js   education ladder (kindergarten → faculty)
    envy.js        the envy mechanic
    levers.js      the mayor's levers
    month.js       monthly turn + report
    unrest.js      protests and riots driven by the affair risk
    effects.js     generic effects (dilemmas, wishes), modifiers, delayed consequences
    dilemmas.js    picking and resolving dilemma cards (incl. story chains)
    wishes.js      citizens' wishes: spawn, pay/build, expire
    elections.js   vote, recount, epilogue
    envelopes.js   loyalty envelopes (secret account)
    seasons.js     seasons from the month
    mapEvents.js   live map events (city events, site protests, openings, cyclists, graffiti …)
    partyIncidents.js  what happens after a party
    eastereggs.js  small hidden surprises
    taxes.js       household tax set by the player: money vs. mood
    population.js  residents of the existing city + new housing, tax households
    kpk.js         anti-corruption investigation trigger
    construction.js  scaffolding and ribbon-cutting openings
    upgrades.js    building upgrades
    mayor.js       the mayor in person: handshakes, listening
    save.js        save/load (JSON snapshot; the grid as changes from the baked map)
    stats.js       mood, support, averages, income/expenses
    texts.js       Slovenian in-game text
    util.js        small helpers
    content/       Slovenian content: projects, districts, dilemmas, city dilemmas, stories,
                   campaign, vecernik, wishes, upgrades
  render/          Three.js (orthographic isometric camera)
    scene.js       MapView: renderer, lights, picking, shadows redrawn only on change
    camera.js      zoom toward the cursor / pan / 90° rotation
    coords.js      tile ↔ world coordinates, terrain height
    models.js      low-poly models from primitives
    merge.js       merges static meshes per material
    world.js       terrain, hand-made landmarks, the mayor's tiles in merged chunks, surrounding hills
    geoLayer.js    the real city from geometry: buildings, streets, river, rail, parks and woods
    projects.js    project plots, pins, planned routes, building sites, finished projects
    projectModels.js  finished projects as real buildings; tram and Slovenska street furniture
    city.js        brownfield tiles
    scenery.js     decoration on meadows and hills
    landmarks.js   Ljubljana's landmarks (castle, Tromostovje, Nebotičnik, Metelkova …)
    vehicles.js    traffic
    krpan.js       the rare visitor with his mare (easter egg)
    citizens.js    walking figures (road pathing, party dancing)
    preview.js     ghost model for construction preview
    overlay.js     envy map
    effects.js     snow, party lights and notes
    labels.js      HTML district labels, thought bubbles, event marker
    mapEvents.js   animated actors for live map events
    mayor.js       the mayor walking on the map
  audio/           everything synthesised with Web Audio (no audio files)
    music.js       soundtrack player and style switch (minor key during riots)
    turbofolk.js   the turbofolk soundtrack
    sfx.js         sound effects and protest/riot ambience
    context.js     shared audio context
  ui/              HTML interface: top bar, sidebar, projects panel, promises, campaign panel,
                   Večernik ticker, dilemma cards, citizen popup, month report, tutorial …
  maps/            ljubljana.data.json (baked) and ljubljana.js (hand-picked spots)
scripts/
  ljubljana/       OSM fetch + bake scripts, hand-made place lists, bake preview
  balance-sim.mjs  headless balance bots
tests/             node --test suites (rules, levers, unrest/elections, campaign, city stories, projects,
                   news, no-confidence, kpk, content, save/seasons, map events, taxes, party,
                   population, services, roads, easter eggs, balance)
```

In dev mode `window.__obcina` exposes `{ game, view }` for debugging.
