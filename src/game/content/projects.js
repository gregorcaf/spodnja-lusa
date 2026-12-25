// The city's big projects (Slovenian text). Real places and real, publicly known projects;
// every person and company in the texts is fictional, and the jokes are about types of
// situations, not about real cases.
//
// kind: 'site'   on a real plot (see SITES in the map data), drawn as `visual` when finished
//       'street' on real streets (geo `streets[key]`), drawn as an overlay
//       'small'  a quick project on a free plot of `district` (chosen when it starts), drawn as `visual`
// cost € (paid at the start), months to build (× CONFIG.projects.timeScale), monthly €/month when done (+ income, − upkeep),
// effect on completion: homeHappy (the site's district), envyElse (everyone else), allHappy, propaganda,
// during: monthly happiness in the site's district while it's a building site (usually negative).
// affects: other districts the works pass through (street projects): they get `during` too.

export const PROJECTS = [
  {
    id: 'stozice', kind: 'site', site: 'stozice', visual: 'mall', icon: '🏟️',
    name: 'Dokončanje Stožic',
    desc: 'Stadion stoji, okolica pa že leta čaka na »drugo fazo«. Trgovski center pod tribuno bi končno odprl vrata.',
    cost: 160000, months: 10, monthly: 2500,
    effect: { homeHappy: 10, envyElse: 6, allHappy: 1, propaganda: 6 },
    during: -0.5,
    done: 'Stožice so končane. Na otvoritvi je bilo več kamer kot obiskovalcev, a parkirišče je bilo polno.',
  },
  {
    id: 'c0', kind: 'site', site: 'c0', visual: 'works', icon: '🚽',
    name: 'Kanal C0',
    desc: 'Kanalizacijski zbiralnik pod mestom. Nihče ga ne bo nikoli videl, vsi ga bodo plačevali.',
    cost: 120000, months: 12, monthly: -800,
    effect: { homeHappy: 4, envyElse: 0, allHappy: 3, propaganda: 2 },
    during: -1,
    done: 'Kanal C0 je končan. Najbolj vesele so ribe v Savi; svetniki se o tem še prepirajo.',
  },
  {
    id: 'postaja', kind: 'site', site: 'postaja', visual: 'station', icon: '🚉',
    name: 'Nova železniška postaja',
    desc: 'Potniški center z vsem, kar sodi zraven. Načrti so stari že toliko, da imajo svoj muzej.',
    cost: 220000, months: 14, monthly: 1500,
    effect: { homeHappy: 8, envyElse: 4, allHappy: 3, propaganda: 8 },
    during: -0.8,
    done: 'Nova postaja je odprta. Vlaki zamujajo enako kot prej, ampak v lepši stavbi.',
  },
  {
    id: 'rog', kind: 'site', site: 'rog', visual: 'culture', icon: '🎨',
    name: 'Prenova Roga',
    desc: 'Stara tovarna postane center za ustvarjanje. Ali stanovanja. Ali oboje – odvisno od seje.',
    cost: 70000, months: 7, monthly: -400,
    effect: { homeHappy: 7, envyElse: 3, allHappy: 1, propaganda: 4 },
    during: -0.4,
    done: 'Rog je prenovljen. Nekdo je že narisal prvi grafit – s štipendijo mestne občine.',
  },
  {
    id: 'kolizej', kind: 'site', site: 'kolizej', visual: 'towers', icon: '🏙️',
    name: 'Stolpnici na Kolizeju',
    desc: 'Gradbišče, ki je postalo znamenitost, bi končno postalo stavba.',
    cost: 110000, months: 9, monthly: 1800,
    effect: { homeHappy: -4, envyElse: 3, allHappy: 0, propaganda: 3 },
    during: -0.6,
    done: 'Stolpnici na Kolizeju stojita. Sosedje so izgubili sonce, mesto pa eno znamenitost manj.',
  },
  {
    id: 'tobacna', kind: 'site', site: 'tobacna', visual: 'tobacna', icon: '🏘️',
    name: 'Soseska Tobačna',
    desc: 'Stanovanja na mestu stare tobačne tovarne. Dimnik ostane – za spomin in za Instagram.',
    cost: 130000, months: 10, monthly: 2200,
    effect: { homeHappy: 6, envyElse: 5, allHappy: 0, propaganda: 3 },
    during: -0.5,
    done: 'Tobačna je nova soseska. Najemnine so takšne, da kadijo samo še investitorji.',
  },
  {
    id: 'smartinska', kind: 'site', site: 'smartinska', visual: 'flats', icon: '🏗️',
    name: 'Šmartinsko partnerstvo',
    desc: 'Nova mestna četrt med Šmartinsko in železnico. Na papirju je že tretjič.',
    cost: 180000, months: 14, monthly: 3000,
    effect: { homeHappy: 8, envyElse: 6, allHappy: 1, propaganda: 5 },
    during: -0.6,
    done: 'Šmartinsko partnerstvo je zgrajeno. Prvi stanovalci so se vselili, trgovine so bile tam že prej.',
  },
  {
    id: 'severni', kind: 'site', site: 'severni', visual: 'social', icon: '🏢',
    name: 'Neprofitna stanovanja',
    desc: 'Stanovanja za mlade družine po dostopni ceni. Čakalna vrsta je že daljša od bloka.',
    cost: 100000, months: 9, monthly: 600,
    effect: { homeHappy: 9, envyElse: 4, allHappy: 2, propaganda: 4 },
    during: -0.3,
    done: 'Neprofitna stanovanja so vseljiva. 400 družin je dobilo ključe, 4.000 pa pismo, da so na vrsti drugo leto.',
  },
  {
    id: 'slovenska', kind: 'street', street: 'slovenska', overlay: 'pedestrian', icon: '🚶', district: 'Center',
    name: 'Slovenska brez avtomobilov',
    desc: 'Glavna ulica postane ulica za pešce in avtobuse. Taksisti že pišejo protestno pismo.',
    cost: 60000, months: 5, monthly: -300,
    effect: { homeHappy: 8, envyElse: 5, allHappy: 1, propaganda: 4 },
    during: -1,
    done: 'Slovenska je zaprta za avtomobile. Pešci so navdušeni, vozniki iščejo pot okoli že tretji dan.',
  },
  {
    id: 'tram', kind: 'street', street: 'tram', overlay: 'tram', icon: '🚋', district: 'Center', affects: ['Bežigrad', 'Vič'],
    name: 'Tramvaj',
    desc: 'Tramvaj od Ježice do Viča. Obljubljen tolikokrat, da ga imajo upokojenci za mit.',
    cost: 260000, months: 16, monthly: -1500,
    effect: { homeHappy: 5, envyElse: 2, allHappy: 5, propaganda: 10 },
    during: -0.8,
    done: 'Po šestdesetih letih spet vozi tramvaj. Prvi dan je zamudil samo enkrat, kar je mestni rekord.',
  },
  {
    id: 'bikes', kind: 'street', street: 'bikes', overlay: 'bikes', icon: '🚴', district: 'Šiška', affects: ['Moste'],
    name: 'Kolesarske steze',
    desc: 'Zelene steze po Celovški in Zaloški. Pločniki postanejo pločniki, kolesarji pa veseli.',
    cost: 35000, months: 4, monthly: -150,
    effect: { homeHappy: 4, envyElse: 2, allHappy: 2, propaganda: 2 },
    during: -0.5,
    done: 'Kolesarske steze so pobarvane. Na njih že parkira dostavnik.',
  },
];

/** Small projects: cheap, a month or two, and something opens between the big ones. */
const SMALL = [
  {
    id: 'fountain', visual: 'fountain', icon: '⛲', district: 'Center',
    name: 'Fontana na trgu',
    desc: 'Nova fontana na trgu. Turisti bodo vanjo metali kovance, mesto jih bo pobiralo.',
    cost: 12000, months: 2, monthly: 100,
    effect: { homeHappy: 4, envyElse: 1, allHappy: 0, propaganda: 2 },
    done: 'Fontana je odprta. Prvi dan so v njej našli 43 € in enega golobja, ki se je kopal.',
  },
  {
    id: 'playground', visual: 'playground', icon: '🛝', district: 'Dravlje',
    name: 'Otroško igrišče',
    desc: 'Tobogan, gugalnice in peskovnik. Starši dobijo klop, otroci modrice.',
    cost: 15000, months: 2, monthly: -100,
    effect: { homeHappy: 5, envyElse: 2, allHappy: 0, propaganda: 1 },
    done: 'Igrišče je odprto. Najdaljša vrsta je bila za tobogan – stali so v njej očetje.',
  },
  {
    id: 'riverlights', visual: 'lights', icon: '💡', district: 'Trnovo',
    name: 'Luči ob nabrežju',
    desc: 'Lučke ob Ljubljanici in Gradaščici. Romantično za zaljubljence, svetlo za kolesarje.',
    cost: 8000, months: 1, monthly: -80,
    effect: { homeHappy: 3, envyElse: 1, allHappy: 1, propaganda: 1 },
    done: 'Nabrežje je osvetljeno. Zaljubljenci so se preselili v temnejši del mesta.',
  },
  {
    id: 'bikeshare', visual: 'bikeshare', icon: '🚲', district: 'Moste',
    name: 'Postaja za izposojo koles',
    desc: 'Dvajset koles za izposojo. Vsaj dvajset dni.',
    cost: 6000, months: 1, monthly: -50,
    effect: { homeHappy: 3, envyElse: 1, allHappy: 0, propaganda: 1 },
    done: 'Postaja za kolesa je odprta. Prvo kolo so vrnili čez tri ure – v Mariboru.',
  },
  {
    id: 'toilet', visual: 'toilet', icon: '🚻', district: 'Šiška',
    name: 'Javno stranišče',
    desc: 'Pametno javno stranišče s samočistilnim sistemom. Najbolj obiskan projekt mandata.',
    cost: 5000, months: 1, monthly: -60,
    effect: { homeHappy: 3, envyElse: 2, allHappy: 0, propaganda: 1 },
    done: 'Javno stranišče je odprto. Na otvoritvi ni bilo traku, je pa bila vrsta.',
  },
  {
    id: 'benches', visual: 'benches', icon: '🪑', district: 'Jarše',
    name: 'Klopi in senca',
    desc: 'Klopi, drevesa in pitnik med bloki. Za upokojence, mamice in golobe.',
    cost: 4000, months: 1, monthly: -30,
    effect: { homeHappy: 4, envyElse: 1, allHappy: 0, propaganda: 1 },
    done: 'Med bloki so nove klopi. Upokojenci so jih zasedli ob šestih zjutraj in jih ne dajo več.',
  },
].map((p) => ({ ...p, kind: 'small', during: 0 }));

PROJECTS.push(...SMALL);

/** Who builds it. */
export const CONTRACTORS = {
  tender: { name: 'Javni razpis', costFactor: 1, secretShare: 0, affair: 0, delayChance: 0.08, overrunChance: 0.06 },
  cousin: { name: 'Bratrančevo podjetje', costFactor: 0.85, secretShare: 0.15, affair: 8, delayChance: 0.3, overrunChance: 0.25 },
};

export const PROJECT_NEWS = {
  start: '{Loc} se je začel projekt »{name}«. Izvajalec: {who}. Rok: {months} mesecev. Optimistično.',
  delay: 'Projekt »{name}« zamuja še {n} mes. Izvajalec pravi, da je kriv dež. Lani je bila kriva suša.',
  overrun: 'Projekt »{name}« se je podražil za {cost}. Aneks št. {k} je že podpisan.',
  rush: 'Aneks za nadure na projektu »{name}«: {cost} več, {n} mes. prej. Delavci so navdušeni, računovodstvo manj.',
  nightOn: 'Na gradbišču »{name}« zdaj delajo tudi ponoči. Sosedje so kupili čepke, bager pa luči.',
  nightOff: 'Na gradbišču »{name}« je ponoči spet tiho. Sosedje so prvič po mesecih spali.',
  election: 'Projekt »{name}« je odprt tik pred volitvami. Naključje, pravi župan. Volivci si bodo zapomnili.',
};

/** What a building site is doing (stage 0–2). */
export const STAGES = ['🕳️ izkop', '🏗️ konstrukcija', '🎉 likof in zaključna dela'];
