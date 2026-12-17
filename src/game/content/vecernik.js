// »Večernik«, the city's (fictional) evening paper: headlines written from the state of the city
// (Slovenian player-facing text). Placeholders are filled in headlines.js; every person is fictional.

export const HEADLINES = {
  building: [
    '»{project}«: gradbišče je odprto že {done} mes., do konca še {left}. Optimistično.',
    'Obiskali smo gradbišče »{project}«. Bager je delal, delavci so ga gledali.',
  ],
  late: [
    '»{project}« zamuja. Aneks št. {annexes} je podpisan, rok je »okviren«.',
    'Bralci sprašujejo, kdaj bo »{project}« končan. Izvajalec sprašuje isto.',
  ],
  night: ['Sosedje gradbišča »{project}« ne spijo. Ponoči bager, podnevi novinarji.'],
  done: ['Mesec dni po otvoritvi: »{project}« še stoji. Uredništvo je presenečeno.'],
  wish: [
    '{Loc} še vedno čakajo: {what}. Peticija ima več podpisov kot četrt prebivalcev.',
    'Anketa Večernika: {loc} bi za {what} zamenjali župana. Ali vsaj podžupana.',
  ],
  graffiti: ['Na mestnih fasadah je že {n} grafitov. Komunala obljublja čiščenje »do pomladi«.'],
  debt: [
    'Mesto dolguje {debt}. Banka je županu poslala voščilnico in opomin v isti kuverti.',
    'Obresti za mestni dolg ta mesec: {interest}. Za ta denar bi dobili tri fontane.',
  ],
  rich: ['Mestna blagajna je polna: {budget}. Svetniki že predlagajo, za kaj bi ga porabili. Predlogov je 47.'],
  taxHigh: ['Davek je {rate} na gospodinjstvo. Bralci pišejo, da se jim bolj splača živeti v Mariboru.'],
  taxLow: ['Davek je samo {rate}. Bralci so navdušeni, mestni računovodja manj.'],
  affair: ['Viri Večernika: o bratrancu in razpisih se govori vedno glasneje. Župan ni dosegljiv.'],
  promise: ['Županova obljuba »{label}«: do volitev je še {months} mes. Preverjamo.'],
  election: ['Do volitev je še {months} mes. Kandidati že vadijo nasmehe.'],
  poll: [
    'Anketa Večernika: župan {mayor} %, {opponent} {rival} %, neodločeni pa še vedno iščejo parkirno mesto.',
    'Najnovejša anketa: {mayor} % za župana. {opponent} pravi, da ankete lažejo – razen tistih, ki jih vodi.',
  ],
  unrest: ['Na ulicah je nemirno. Večernik je za vsak primer zaklenil uredništvo.'],
  happy: ['Raziskava: Ljubljančani so letos nenavadno zadovoljni. Strokovnjaki svarijo, da to ne bo trajalo.'],
};

/** Ferdo Betonik's weekly column (the fictional ex-mayor, EX_MAYOR in content/stories.js; declined by hand). */
export const COLUMN = [
  'Kolumna Ferda Betonika: »V mojih časih so se gradbišča končala. Ne vedno, ampak včasih.«',
  'Kolumna Ferda Betonika: »Mladi župan se trudi. To je lepo. Trud še ni nobenega mesta zgradil.«',
  'Kolumna Ferda Betonika: »Tramvaj sem obljubil že jaz. To ni kritika, to je avtorska pravica.«',
  'Kolumna Ferda Betonika: »Pogrešam mesto. Mesto pa, kot kaže, ne pogreša mene. Še.«',
  'Kolumna Ferda Betonika: »Bratranec ni beseda, ki bi se je bilo treba sramovati. Je družina.«',
];

/** Lines for the column once a project is finished: he started it, of course. */
export const COLUMN_DONE = ['Kolumna Ferda Betonika: »Projekt {project} je končan. Čestitam sebi – idejo sem imel že leta 2009.«'];

export const MARIBOR = [
  'Maribor napoveduje, da bo do leta 2030 imel več krožišč kot Ljubljana. Ljubljana se ne odziva.',
  'Večernik je preveril: v Mariboru Ljubljani pravijo »gradbišče z gradom«. Uredništvo je užaljeno.',
  'Turisti iz Maribora so na Tromostovju fotografirali samo dva mostova. Tretji jim ni bil všeč.',
  'Maribor odpira novo kolesarsko stezo. Kolesarji iz Ljubljane se že vozijo tja na izlet.',
];
