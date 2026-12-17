# Map data

`ljubljana.data.json` (the game grid) and `../../public/maps/ljubljana.geo.json` (the geometry the
city is drawn from) are baked from OpenStreetMap by `scripts/ljubljana/bake.mjs` (roads, water,
parks and woods, railways, buildings, land use and the city district boundaries), plus the
hand-made lists in `scripts/ljubljana/places.mjs`.

Map data © OpenStreetMap contributors. The baked files are derived databases and is available
under the Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/
See https://www.openstreetmap.org/copyright. The game shows the credit in the corner of the map.

`ljubljana.js` holds a few hand-picked spots the game uses (where protests gather, the visitor's
path, the starting view).
