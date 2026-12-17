// Downloads the OpenStreetMap data the Ljubljana map is baked from, through the Overpass API.
// Run by hand: `node scripts/ljubljana/fetch.mjs`. Raw responses are cached in raw/ (git-ignored);
// a file that already exists is not downloaded again. Data © OpenStreetMap contributors, ODbL.

import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BBOX } from './bbox.mjs';

const RAW = join(dirname(fileURLToPath(import.meta.url)), 'raw');
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const B = `${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east}`;

// One query per layer, so a busy server only has to answer small requests.
const QUERIES = {
  roads: `way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link|pedestrian)$"](${B});out geom;`,
  water: `(way["waterway"~"^(river|canal)$"](${B});way["natural"="water"](${B});rel["natural"="water"](${B});way["water"="river"](${B}););out geom;`,
  green: `(way["leisure"="park"](${B});rel["leisure"="park"](${B});way["landuse"="forest"](${B});rel["landuse"="forest"](${B});way["natural"="wood"](${B});rel["natural"="wood"](${B}););out geom;`,
  rail: `way["railway"="rail"](${B});out geom;`,
  // The city districts (četrtne skupnosti) are tagged boundary=place.
  districts: `rel["boundary"="place"]["name"~"^Četrtna skupnost"](${B});out geom;`,
  buildings: `way["building"](${B});out center tags;`,
  // For the real-geometry layer: building outlines with heights, the smaller streets, and the
  // river as an area (riverbank polygons).
  outlines: `way["building"](${B});out geom;`,
  streets: `way["highway"~"^(residential|living_street|unclassified|pedestrian)$"](${B});out geom;`,
  riverAreas: `(way["natural"="water"]["water"~"^(river|canal)$"](${B});rel["natural"="water"]["water"~"^(river|canal)$"](${B});way["waterway"="riverbank"](${B}););out geom;`,
  landuse: `way["landuse"~"^(industrial|retail|commercial|residential|cemetery|farmland|meadow|grass|brownfield|construction)$"](${B});out geom;`,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function query(body) {
  let wait = 10_000;
  for (let attempt = 0; attempt < 12; attempt++) {
    const url = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'User-Agent': 'map-bake-script/1.0', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(`[out:json][timeout:180];${body}`),
      });
      const text = await res.text();
      if (res.ok && text.startsWith('{')) {
        const json = JSON.parse(text);
        if (!json.remark?.includes('runtime error')) return json;
      }
      console.log(`  ${url}: HTTP ${res.status}, retrying in ${wait / 1000} s`);
    } catch (e) {
      console.log(`  ${url}: ${e.message}, retrying in ${wait / 1000} s`);
    }
    await sleep(wait);
    wait = Math.min(wait * 1.5, 120_000);
  }
  throw new Error('Overpass did not answer');
}

mkdirSync(RAW, { recursive: true });
const only = process.argv.slice(2);
for (const [name, body] of Object.entries(QUERIES)) {
  if (only.length && !only.includes(name)) continue;
  const file = join(RAW, `${name}.json`);
  if (existsSync(file)) {
    console.log(`${name}: cached`);
    continue;
  }
  console.log(`${name}: downloading …`);
  const json = await query(body);
  writeFileSync(file, JSON.stringify(json));
  console.log(`${name}: ${json.elements.length} elements`);
}
