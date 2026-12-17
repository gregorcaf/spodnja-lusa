// Hand-made lists the bake script needs on top of OpenStreetMap: hills, landmarks,
// redevelopment sites and the Slovenian names of the city districts.

/** Hills: centre, radius and peak height above the plain, in metres (heights are exaggerated in the game). */
export const HILLS = [
  { name: 'Grajski grič', lat: 46.0489, lon: 14.5083, radius: 300, peak: 75 },
  { name: 'Rožnik', lat: 46.0555, lon: 14.4665, radius: 900, peak: 100 },
  { name: 'Šišenski hrib', lat: 46.0645, lon: 14.4795, radius: 600, peak: 60 },
  { name: 'Golovec (zahod)', lat: 46.0445, lon: 14.5235, radius: 650, peak: 80 },
  { name: 'Golovec (vzhod)', lat: 46.0385, lon: 14.5375, radius: 800, peak: 90 },
  { name: 'Debeli hrib', lat: 46.0225, lon: 14.5345, radius: 500, peak: 50 },
];

/**
 * Landmarks: centre at lat/lon, footprint [w, h] in metres (the tiles under it can't be built on).
 * `model: true` = drawn by hand in render/landmarks.js (the OSM buildings under it are left out);
 * the others are drawn from their real OSM outlines and only carry the name and the panel text.
 * `on: 'water'` puts a bridge landmark on the river tile nearest to the centre.
 */
export const LANDMARKS = [
  { id: 'grad', name: 'Ljubljanski grad', lat: 46.0490, lon: 14.5083, footprint: [170, 120], model: true },
  { id: 'tromostovje', name: 'Tromostovje', lat: 46.0511, lon: 14.5063, footprint: [40, 40], on: 'water', model: true },
  { id: 'presernov', name: 'Prešernov trg', lat: 46.0515, lon: 14.5060, footprint: [60, 60], model: true },
  { id: 'zmajski', name: 'Zmajski most', lat: 46.0522, lon: 14.5101, footprint: [40, 40], on: 'water', model: true },
  { id: 'neboticnik', name: 'Nebotičnik', lat: 46.0529, lon: 14.5033, footprint: [40, 40] },
  { id: 'nuk', name: 'NUK', lat: 46.0476, lon: 14.5036, footprint: [80, 60] },
  { id: 'stolnica', name: 'Stolnica', lat: 46.0508, lon: 14.5086, footprint: [50, 60], model: true },
  { id: 'trznica', name: 'Plečnikova tržnica', lat: 46.0516, lon: 14.5090, footprint: [120, 40], model: true },
  { id: 'parlament', name: 'Državni zbor', lat: 46.0522, lon: 14.5002, footprint: [70, 70] },
  { id: 'tivoli', name: 'Grad Tivoli', lat: 46.0553, lon: 14.4945, footprint: [60, 50], model: true },
  { id: 'stozice', name: 'Stožice', lat: 46.0802, lon: 14.5233, footprint: [350, 250] },
  { id: 'postaja', name: 'Železniška in avtobusna postaja', lat: 46.0580, lon: 14.5105, footprint: [300, 80] },
  { id: 'fuzine', name: 'Grad Fužine', lat: 46.0506, lon: 14.5635, footprint: [60, 60] },
  { id: 'rog', name: 'Rog', lat: 46.0531, lon: 14.5145, footprint: [90, 70] },
  { id: 'kolizej', name: 'Kolizej', lat: 46.0573, lon: 14.4985, footprint: [100, 80] },
  { id: 'smartinska', name: 'Nakupovalno mesto Šmartinka', lat: 46.0660, lon: 14.5430, footprint: [500, 400] },
  { id: 'zale', name: 'Žale', lat: 46.0705, lon: 14.5245, footprint: [200, 200] },
  { id: 'cankarjev', name: 'Cankarjev dom', lat: 46.0508, lon: 14.4985, footprint: [100, 80] },
  { id: 'krizanke', name: 'Križanke', lat: 46.0474, lon: 14.5021, footprint: [60, 60] },
  { id: 'metelkova', name: 'Metelkova', lat: 46.0567, lon: 14.5180, footprint: [120, 90], model: true },
];

/** Redevelopment sites: free land the mayor can build on (drawn as a fenced wasteland); metres. */
export const BROWNFIELDS = [
  { name: 'Šmartinska', lat: 46.0610, lon: 14.5300, footprint: [250, 200] },
  { name: 'Za postajo', lat: 46.0612, lon: 14.5150, footprint: [250, 120] },
  { name: 'Tobačna', lat: 46.0482, lon: 14.4925, footprint: [120, 120] },
  { name: 'Severni rob', lat: 46.0815, lon: 14.4990, footprint: [250, 250] },
];

/**
 * The city districts (četrtne skupnosti) with their Slovenian cases.
 * `rivals`: districts especially envious when something gets built here ('*' = everyone).
 */
export const DISTRICT_INFO = {
  'Center': { loc: 'v Centru', from: 'iz Centra', rivals: ['*'] },
  'Bežigrad': { loc: 'za Bežigradom', from: 'izza Bežigrada', rivals: ['Šiška', 'Posavje', 'Črnuče'] },
  'Šiška': { loc: 'v Šiški', from: 'iz Šiške', rivals: ['Bežigrad', 'Dravlje'] },
  'Vič': { loc: 'na Viču', from: 'z Viča', rivals: ['Rožnik', 'Trnovo'] },
  'Rožnik': { loc: 'na Rožniku', from: 'z Rožnika', rivals: ['Vič', 'Šiška'] },
  'Trnovo': { loc: 'v Trnovem', from: 'iz Trnovega', rivals: ['Vič', 'Rudnik'] },
  'Moste': { loc: 'v Mostah', from: 'iz Most', rivals: ['Jarše', 'Polje', 'Golovec'] },
  'Jarše': { loc: 'v Jaršah', from: 'iz Jarš', rivals: ['Moste', 'Bežigrad'] },
  'Polje': { loc: 'v Polju', from: 'iz Polja', rivals: ['Moste', 'Sostro'] },
  'Golovec': { loc: 'na Golovcu', from: 'z Golovca', rivals: ['Rudnik', 'Moste'] },
  'Rudnik': { loc: 'na Rudniku', from: 'z Rudnika', rivals: ['Golovec', 'Trnovo'] },
  'Posavje': { loc: 'v Posavju', from: 'iz Posavja', rivals: ['Bežigrad', 'Črnuče'] },
  'Črnuče': { loc: 'v Črnučah', from: 'iz Črnuč', rivals: ['Posavje', 'Šentvid', 'Center'] },
  'Šentvid': { loc: 'v Šentvidu', from: 'iz Šentvida', rivals: ['Dravlje', 'Črnuče', 'Center'] },
  'Dravlje': { loc: 'v Dravljah', from: 'iz Dravelj', rivals: ['Šiška', 'Šentvid'] },
  'Sostro': { loc: 'v Sostrem', from: 'iz Sostrega', rivals: ['Polje', 'Golovec'] },
  'Šmarna gora': { loc: 'na Šmarni gori', from: 's Šmarne gore', rivals: ['Šentvid', 'Črnuče'] },
};

/** Project sites: real plots where the big city projects happen (centre, size in metres). */
export const SITES = [
  { id: 'stozice', lat: 46.0806, lon: 14.5236, size: [380, 260] },
  { id: 'postaja', lat: 46.0582, lon: 14.5105, size: [320, 90] },
  { id: 'rog', lat: 46.0531, lon: 14.5145, size: [110, 80] },
  { id: 'kolizej', lat: 46.0573, lon: 14.4985, size: [110, 90] },
  { id: 'tobacna', lat: 46.0482, lon: 14.4925, size: [150, 120] },
  { id: 'smartinska', lat: 46.0610, lon: 14.5300, size: [260, 200] },
  { id: 'severni', lat: 46.0815, lon: 14.4990, size: [240, 220] },
  { id: 'c0', lat: 46.0870, lon: 14.5130, size: [200, 120] },
];

/** Real streets the street projects are drawn on (OSM names). */
export const NAMED_STREETS = {
  slovenska: ['Slovenska cesta'],
  tram: ['Dunajska cesta', 'Slovenska cesta', 'Tržaška cesta'],
  bikes: ['Celovška cesta', 'Zaloška cesta'],
};
