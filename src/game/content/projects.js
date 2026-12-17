// The city's big projects (Slovenian text). Real places and real, publicly known projects;
// every person and company in the texts is fictional, and the jokes are about types of
// situations, not about real cases.
//
// kind: 'site'   on a real plot (see SITES in the map data), drawn as `visual` when finished
//       'street' on real streets (geo `streets[key]`), drawn as an overlay
// cost € (paid at the start), months to build, monthly €/month when done (+ income, − upkeep),
// effect on completion: homeHappy (the site's district), envyElse (everyone else), allHappy, propaganda,
// during: monthly happiness in the site's district while it's a building site (usually negative).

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
    id: 'tobacna', kind: 'site', site: 'tobacna', visual: 'flats', icon: '🏘️',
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
    id: 'tram', kind: 'street', street: 'tram', overlay: 'tram', icon: '🚋', district: 'Center',
    name: 'Tramvaj',
    desc: 'Tramvaj od Ježice do Viča. Obljubljen tolikokrat, da ga imajo upokojenci za mit.',
    cost: 260000, months: 16, monthly: -1500,
    effect: { homeHappy: 5, envyElse: 2, allHappy: 5, propaganda: 10 },
    during: -0.8,
    done: 'Po šestdesetih letih spet vozi tramvaj. Prvi dan je zamudil samo enkrat, kar je mestni rekord.',
  },
  {
    id: 'bikes', kind: 'street', street: 'bikes', overlay: 'bikes', icon: '🚴', district: 'Šiška',
    name: 'Kolesarske steze',
    desc: 'Zelene steze po Celovški in Zaloški. Pločniki postanejo pločniki, kolesarji pa veseli.',
    cost: 35000, months: 4, monthly: -150,
    effect: { homeHappy: 4, envyElse: 2, allHappy: 2, propaganda: 2 },
    during: -0.5,
    done: 'Kolesarske steze so pobarvane. Na njih že parkira dostavnik.',
  },
];

/** Who builds it. */
export const CONTRACTORS = {
  tender: { name: 'Javni razpis', costFactor: 1, secretShare: 0, affair: 0, delayChance: 0.08, overrunChance: 0.06 },
  cousin: { name: 'Bratrančevo podjetje', costFactor: 0.85, secretShare: 0.15, affair: 8, delayChance: 0.3, overrunChance: 0.25 },
};

export const PROJECT_NEWS = {
  start: '{Loc} se je začel projekt »{name}«. Izvajalec: {who}. Rok: {months} mesecev. Optimistično.',
  delay: 'Projekt »{name}« zamuja še {n} mes. Izvajalec pravi, da je kriv dež. Lani je bila kriva suša.',
  overrun: 'Projekt »{name}« se je podražil za {cost}. Aneks št. {k} je že podpisan.',
};
