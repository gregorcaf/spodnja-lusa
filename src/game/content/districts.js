// What each district is like (Slovenian player-facing text). Keyed by the district's name in the
// map data. A caricature of the neighbourhoods, never of real people.
//
//   motto            one line shown in the services panel and the district help
//   wants            the service the district keeps asking for (a tile type, see SERVICE_TYPES)
//   likes, dislikes  project ids: a bonus or a grudge for the whole district when one is finished
//   tax              how much the house tax hurts here (1 = like everyone)
//   envy             how fast the district gets envious (1 = like everyone)

export const DISTRICT_TRAITS = {
  'Center': {
    motto: 'Turisti, hrup in kavarne. Želijo si miru – in parkirno mesto.',
    wants: 'police',
    likes: ['slovenska', 'rog', 'tram'],
    dislikes: ['kolizej'],
    tax: 0.8,
    envy: 0.8,
  },
  'Bežigrad': {
    motto: 'Študenti, stadion in Dunajska. Vse se vrti okoli Stožic.',
    wants: 'faculty',
    likes: ['stozice', 'tram'],
    dislikes: ['c0'],
    tax: 1,
    envy: 1,
  },
  'Šiška': {
    motto: 'Ponosna in glasna. Če nekaj dobi Bežigrad, hoče Šiška dvakrat več.',
    wants: 'hall',
    likes: ['bikes', 'severni'],
    dislikes: ['kolizej', 'stozice'],
    tax: 1,
    envy: 1.3,
  },
  'Vič': {
    motto: 'Vozniki iz predmestja. Vsak dan v koloni na Tržaški.',
    wants: 'clinic',
    likes: ['tram', 'tobacna'],
    dislikes: ['slovenska'],
    tax: 1,
    envy: 1,
  },
  'Rožnik': {
    motto: 'Vile, gozd in mir. Vsak bager je osebna žalitev.',
    wants: 'kindergarten',
    likes: ['bikes'],
    dislikes: ['tobacna', 'kolizej'],
    tax: 0.7,
    envy: 1.2,
  },
  'Trnovo': {
    motto: 'Kolesa, vrtički in kava s sojinim mlekom.',
    wants: 'inn',
    likes: ['bikes', 'slovenska', 'rog'],
    dislikes: ['postaja'],
    tax: 0.9,
    envy: 0.9,
  },
  'Moste': {
    motto: 'Delavska četrt. Hočejo službe, ne galerij.',
    wants: 'factory',
    likes: ['smartinska', 'postaja'],
    dislikes: ['rog'],
    tax: 1.3,
    envy: 1.1,
  },
  'Jarše': {
    motto: 'Bloki in BTC. Na seznamu mestnih prioritet vedno zadnji.',
    wants: 'shop',
    likes: ['smartinska', 'severni'],
    dislikes: [],
    tax: 1.2,
    envy: 1.4,
  },
  'Golovec': {
    motto: 'Hiše na hribu in dva avta na družino. Kolesarske steze so zarota.',
    wants: 'garage',
    likes: ['c0'],
    dislikes: ['bikes', 'slovenska'],
    tax: 1.1,
    envy: 1,
  },
  'Rudnik': {
    motto: 'Nakupovalna središča in obvoznica. Avto je član družine.',
    wants: 'firehouse',
    likes: ['postaja'],
    dislikes: ['slovenska', 'bikes'],
    tax: 1.1,
    envy: 1.1,
  },
  'Posavje': {
    motto: 'Ob Savi, daleč od vsega. Kanal pod vrtom ni njihova ideja o napredku.',
    wants: 'school',
    likes: ['severni'],
    dislikes: ['c0'],
    tax: 1.2,
    envy: 1.3,
  },
  'Šentvid': {
    motto: 'Mlade družine in vrtci s čakalno vrsto do upokojitve.',
    wants: 'highschool',
    likes: ['severni', 'tram'],
    dislikes: [],
    tax: 1,
    envy: 1.1,
  },
  'Dravlje': {
    motto: 'Mirna spalna četrt. Želijo si le, da bi jih kdo opazil.',
    wants: 'kindergarten',
    likes: ['bikes', 'severni'],
    dislikes: ['kolizej'],
    tax: 1,
    envy: 1.2,
  },
};

export const DISTRICT_NEWS = {
  liked: '{Loc} so navdušeni nad projektom »{name}«. Nekateri pravijo, da je to prva pametna odločitev župana.',
  disliked: '{Loc} so jezni zaradi projekta »{name}«. Na balkonih so se pojavili transparenti.',
  wish: '{Loc} so dobili, kar so hoteli: {what}. Končno.',
  nag: [
    '{Loc} spet zbirajo podpise. Hočejo samo eno: {what}. Peticija je že daljša od Slovenske.',
    'Četrtna skupnost {district} je županu poslala pismo. Zadeva: {what}. Že petič.',
    '{Loc} sprašujejo, zakaj imajo drugi vse. Na njihovem seznamu želja je še vedno {what}.',
  ],
};
