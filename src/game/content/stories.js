// Story chains (Slovenian player-facing text): dilemma cards where a choice brings the next step a few
// months later (`next`). The opener of each chain is an ordinary card shown once per game (`once`);
// the steps after it are `chain` cards. Every person and company is fictional; the jokes are about
// general patterns of big-city politics, not about real cases.

/** The fictional long-time mayor before the player: predecessor, rival and »mentor« in one. */
export const EX_MAYOR = 'Ferdo Betonik';
const EX = EX_MAYOR;

export const STORIES = [
  // --- The eternal mayor ---------------------------------------------------------------------------
  {
    id: 'ferdo-office',
    once: true,
    title: 'Večni župan',
    text: `Bivši župan ${EX} je vodil mesto 24 let. Še vedno vsak dan pride na magistrat in sedi v svoji stari pisarni. Pravi, da »samo pregleduje pošto«.`,
    options: [
      {
        label: 'Daj mu častno pisarno',
        effect: { budget: -3000, propaganda: 3 },
        news: `${EX} ima častno pisarno. Na vratih piše »Župan«. Brez »bivši«.`,
        next: { id: 'ferdo-advice', in: 3 },
      },
      {
        label: 'Zamenjaj ključavnico',
        effect: { happy: 1, affair: 2 },
        news: `${EX} je pred zaklenjenimi vrati zdržal tri ure. Nato je poklical novinarje.`,
        next: { id: 'ferdo-column', in: 2 },
      },
    ],
  },
  {
    id: 'ferdo-advice',
    chain: true,
    title: 'Nasvet starega mačka',
    text: `${EX} ima nasvet: »Postajo sem obljubil leta 2008. Če jo obljubiš še ti, bo vsaj tradicija.« Ponuja tudi seznam »zanesljivih« podjetij.`,
    options: [
      {
        label: 'Vzemi seznam',
        effect: { secret: 6000, affair: 6, propaganda: 2 },
        news: 'Seznam podjetij je dolg in zelo družinski. Vsa imajo isti naslov.',
        next: { id: 'ferdo-plaque', in: 4 },
      },
      {
        label: 'Hvala, bom sam',
        effect: { happy: 2 },
        news: `${EX} je užaljen. »Tudi jaz sem bil nekoč mlad in pošten,« je dejal. »Mine.«`,
        next: { id: 'ferdo-column', in: 2 },
      },
    ],
  },
  {
    id: 'ferdo-column',
    chain: true,
    title: 'Kolumna bivšega župana',
    text: `${EX} piše tedensko kolumno »Kako se vodi mesto«. Vsak teden je o tebi. Nikoli ni pohvalna.`,
    options: [
      {
        label: 'Odgovori javno',
        effect: { propaganda: 4, happy: -2, envy: 2 },
        news: 'Župan je odgovoril s svojo kolumno. Mesto zdaj bere dve kolumni in ne verjame nobeni.',
        next: { id: 'ferdo-comeback', in: 4 },
      },
      {
        label: 'Povabi ga na kosilo',
        effect: { secret: -3000, affair: 3 },
        news: `Kosilo z bivšim županom je trajalo šest ur. Račun je plačal skrivni račun, kolumna pa je ta teden o vremenu.`,
        next: { id: 'ferdo-plaque', in: 4 },
      },
    ],
  },
  {
    id: 'ferdo-comeback',
    chain: true,
    title: 'Vrnitev legende',
    text: `${EX} je razglasil, da bo na naslednjih volitvah spet kandidiral. »Mesto me potrebuje,« pravi. »Še posebej moja podjetja.«`,
    options: [
      {
        label: 'Kampanja proti njemu',
        effect: { budget: -10000, propaganda: 8, envy: 3 },
        news: `Plakati »Ne vračajmo se nazaj« so povsod. ${EX} jih je pohvalil: »Končno nekdo zna delati kampanjo.«`,
        later: [{ in: 3, effect: { propaganda: 4 }, news: `${EX} je umaknil kandidaturo. Uradno zaradi vnukov, neuradno zaradi anket.` }],
      },
      {
        label: 'Ignoriraj ga',
        effect: { happy: -2 },
        news: `${EX} je odprl volilni štab v svoji stari pisarni. Ključ je imel še od prej.`,
        later: [
          {
            in: 3,
            chance: 0.5,
            effect: { happy: -4, affair: 4 },
            news: `${EX} na shodih razlaga, da je on začel vse projekte, ki jih ti končuješ. Ljudje mu verjamejo.`,
            elseNews: `${EX} je po dveh shodih odnehal. Prišlo je deset ljudi, od tega osem njegovih sorodnikov.`,
          },
        ],
      },
    ],
  },
  {
    id: 'ferdo-plaque',
    chain: true,
    title: 'Spominska plošča',
    text: `Prijatelji bivšega župana predlagajo spominsko ploščo na magistratu: »Tukaj je 24 let delal za mesto.«`,
    options: [
      {
        label: 'Odkrij ploščo',
        effect: { budget: -4000, propaganda: 5, happy: -1 },
        news: `Plošča je odkrita. ${EX} je imel govor, ki je trajal dlje kot njegov zadnji mandat.`,
      },
      {
        label: 'Plošče so za mrtve',
        effect: { happy: 2, affair: 2 },
        news: `${EX} je izjavil, da je »zelo živ«. Za dokaz je odprl še eno gradbišče. Brez dovoljenja.`,
      },
    ],
  },

  // --- The friendly construction company --------------------------------------------------------
  {
    id: 'beton-offer',
    once: true,
    title: 'Ponudba, ki se ne zavrne',
    text: 'Gradbeno podjetje Večni Beton d.o.o. ponuja, da mestu zgradi novo dvorano »zastonj«. V zameno hoče le malo zemljišča ob Tivoliju.',
    options: [
      {
        label: 'Zastonj je zastonj',
        effect: { propaganda: 5, secret: 5000, affair: 6 },
        news: 'Pogodba z Večnim Betonom je podpisana. Ima 300 strani, od tega 290 drobnega tiska.',
        next: { id: 'beton-land', in: 3 },
      },
      {
        label: 'Tivoli ni naprodaj',
        effect: { happy: 3 },
        news: 'Mesto je ponudbo zavrnilo. Direktor Večnega Betona je rekel, da »ima čas«. Veliko časa.',
        next: { id: 'beton-lawsuit', in: 3 },
      },
    ],
  },
  {
    id: 'beton-land',
    chain: true,
    title: 'Malo več zemljišča',
    text: 'Večni Beton sporoča, da »malo zemljišča« pomeni pol parka. In da je dvorana zdaj »skoraj zastonj« – 40.000 €.',
    options: [
      {
        label: 'Plačaj in molči',
        effect: { budget: -40000, secret: 6000, affair: 8 },
        news: 'Dvorana raste. Park se krči. Direktor Večnega Betona si je kupil jahto z imenom »Tivoli«.',
        next: { id: 'beton-bill', in: 4 },
      },
      {
        label: 'Prekini pogodbo',
        effect: { budget: -15000, happy: 4, propaganda: 2 },
        news: 'Mesto je pogodbo prekinilo in plačalo kazen. Park je rešen, proračun manj.',
      },
    ],
  },
  {
    id: 'beton-bill',
    chain: true,
    title: 'Račun za zastonj',
    text: 'Dvorana je končana. Večni Beton je poslal še zadnji račun – za »nepredvidena dela«. Novinarji že sprašujejo.',
    options: [
      {
        label: 'Plačaj še to',
        effect: { budget: -25000, propaganda: 6, affair: 5 },
        news: 'Zastonjska dvorana je mesto stala 65.000 €. Na otvoritvi je direktor Večnega Betona prerezal trak in poslal račun za škarje.',
      },
      {
        label: 'Daj vse novinarjem',
        effect: { secretShare: -0.5, affair: -10, happy: 4 },
        news: 'Župan je novinarjem predal vso dokumentacijo. Večni Beton je v preiskavi, županu pa je ostala polovica skrivnega računa – za vsak primer.',
      },
    ],
  },
  {
    id: 'beton-lawsuit',
    chain: true,
    title: 'Tožba',
    text: 'Večni Beton toži mesto za »izgubljeni dobiček« dvorane, ki je nikoli niso začeli graditi. Odvetniki so dragi.',
    options: [
      {
        label: 'Poravnava',
        effect: { budget: -12000 },
        news: 'Mesto je plačalo poravnavo. Večni Beton je denar porabil za prenovo svoje stavbe. Brez dovoljenja.',
      },
      {
        label: 'Gremo na sodišče',
        effect: { budget: -4000 },
        news: 'Sodni postopek se je začel. Prva obravnava bo čez dve leti, če ne bo dopustov.',
        later: [
          {
            in: 4,
            chance: 0.6,
            effect: { budget: 8000, propaganda: 4 },
            news: 'Mesto je dobilo tožbo proti Večnemu Betonu! Odvetnik je zahteval polovico zmage.',
            elseEffect: { budget: -15000 },
            elseNews: 'Mesto je izgubilo tožbo. Sodnik je bil, po naključju, nekoč zaposlen pri Večnem Betonu.',
          },
        ],
      },
    ],
  },

  // --- The temporary solution ---------------------------------------------------------------
  {
    id: 'temp-container',
    once: true,
    title: 'Začasni zabojnik',
    text: 'Pred železniško postajo že 15 let stoji »začasni« zabojnik za prodajo vozovnic. Nekdo je nanj nalepil rojstnodnevni balon.',
    options: [
      {
        label: 'Pobarvaj ga',
        effect: { budget: -1000, happy: 1 },
        news: 'Zabojnik je pobarvan. Zdaj je začasen in zelen.',
        next: { id: 'temp-heritage', in: 3 },
      },
      {
        label: 'Odstrani ga',
        effect: { budget: -3000, happy: -2 },
        news: 'Zabojnik je odstranjen. Vozovnice se zdaj prodajajo iz avtomobila na parkirišču. Začasno.',
        next: { id: 'temp-car', in: 3 },
      },
    ],
  },
  {
    id: 'temp-heritage',
    chain: true,
    title: 'Kulturna dediščina',
    text: 'Zavod za varstvo dediščine predlaga, da zabojnik razglasijo za spomenik: »Simbol slovenske začasnosti.«',
    options: [
      {
        label: 'Naj bo spomenik',
        effect: { propaganda: 4, budget: 2000 },
        news: 'Zabojnik je spomenik. Turisti se fotografirajo pred njim, vozovnice pa še vedno prodajajo v njem.',
      },
      {
        label: 'Postajo bomo zgradili',
        effect: { propaganda: 2, happy: 2 },
        news: 'Župan je obljubil novo postajo. Zabojnik so preventivno zaščitili s še enim zabojnikom.',
        later: [
          {
            in: 6,
            chance: 0.5,
            effect: { affair: 4, happy: -3 },
            news: 'Nove postaje še ni. Zabojnik ima zdaj tudi poštni nabiralnik in hišno številko.',
            elseNews: 'Zabojnik je dobil soseda: še en začasni zabojnik. Za informacije.',
          },
        ],
      },
    ],
  },
  {
    id: 'temp-car',
    chain: true,
    title: 'Začasni avtomobil',
    text: 'Prodajalka vozovnic že tri mesece dela iz svojega avtomobila. Zdaj hoče potne stroške in zimske gume.',
    options: [
      {
        label: 'Kupi nov zabojnik',
        effect: { budget: -4000, happy: 2 },
        news: 'Pred postajo stoji nov zabojnik. Začasen. Na njem že visi balon za prvi rojstni dan.',
      },
      {
        label: 'Prodaja na spletu',
        effect: { budget: -6000, happy: -2, propaganda: 3 },
        news: 'Vozovnice se zdaj kupujejo prek aplikacije. Aplikacija deluje v zabojniku pred postajo.',
      },
    ],
  },

  // --- Maribor ------------------------------------------------------------------------------
  {
    id: 'mb-festival',
    once: true,
    title: 'Maribor krade festival',
    text: 'Maribor je organizatorjem poletnega festivala ponudil dvakrat več denarja. »Ljubljana itak že ima vse,« pravijo.',
    options: [
      {
        label: 'Ponudi trikrat več',
        effect: { budget: -15000, propaganda: 4, happy: 2 },
        news: 'Festival ostane v Ljubljani. Maribor je ponudil štirikrat več, a prepozno – plakati so že natisnjeni.',
        next: { id: 'mb-billboard', in: 3 },
      },
      {
        label: 'Naj ga imajo',
        effect: { happy: -3, envy: 4 },
        news: 'Festival gre v Maribor. Ljubljančani so užaljeni, Mariborčani pa ne vedo, kam bi z vsemi obiskovalci.',
        next: { id: 'mb-billboard', in: 3 },
      },
    ],
  },
  {
    id: 'mb-billboard',
    chain: true,
    title: 'Vojna plakatov',
    text: 'Ob avtocesti pri Ljubljani je zrasel mariborski plakat: »Maribor – mesto, kjer najdeš parkirno mesto.«',
    options: [
      {
        label: 'Plakat v Mariboru',
        effect: { budget: -6000, propaganda: 3, envy: 2 },
        news: 'V Mariboru visi ljubljanski plakat: »Ljubljana – mesto, kamor vozi vlak. Včasih.« Mariborčani so ga sneli v eni uri.',
        next: { id: 'mb-derby', in: 3 },
      },
      {
        label: 'Bodi nad tem',
        effect: { happy: -1 },
        news: 'Ljubljana se ne odziva. Maribor je postavil še en plakat: »Vidite? Niti odgovoriti ne znajo.«',
        next: { id: 'mb-derby', in: 3 },
      },
    ],
  },
  {
    id: 'mb-derby',
    chain: true,
    title: 'Stava na derbi',
    text: 'Mariborski župan predlaga stavo na nogometni derbi: kdor izgubi, eno leto nosi dres drugega mesta na vseh sejah.',
    options: [
      {
        label: 'Sprejmi stavo',
        effect: { propaganda: 2, fans: 2 },
        news: 'Stava je sprejeta. Mesto je napeto, prodaja dresov raste na obeh straneh.',
        later: [
          {
            in: 1,
            chance: 0.5,
            effect: { happy: 6, propaganda: 6 },
            news: 'Ljubljana je dobila derbi! Mariborski župan je na seji v ljubljanskem dresu. Pravi, da ga »malo tišči«.',
            elseEffect: { happy: -4, affair: 3 },
            elseNews: 'Ljubljana je izgubila derbi. Župan na sejah nosi vijoličasti dres. Svetniki se ne morejo zbrati.',
          },
        ],
        next: { id: 'mb-truce', in: 4 },
      },
      {
        label: 'Ne stavim na nogomet',
        effect: { happy: -2 },
        news: 'Župan ne stavi. Maribor je razglasil moralno zmago. Že tretjo letos.',
        next: { id: 'mb-truce', in: 4 },
      },
    ],
  },
  {
    id: 'mb-truce',
    chain: true,
    title: 'Mir med mestoma',
    text: 'Maribor ponuja premirje: skupni turistični paket »Dve mesti, ena država, en vlak«. Vlak naj bi vozil vsako uro.',
    options: [
      {
        label: 'Podpiši premirje',
        effect: { budget: -5000, happy: 3, envy: -5, propaganda: 3 },
        news: 'Mesti sta podpisali premirje. Ob podpisu sta se župana rokovala, potem pa vsak zase pohvalila svoje mesto.',
      },
      {
        label: 'Rivalstvo je tradicija',
        effect: { propaganda: 4, envy: 3 },
        news: 'Premirja ne bo. Ljubljančani so olajšani – brez Maribora ne bi vedeli, na koga biti fovšni.',
      },
    ],
  },

  // --- Kralji ulice ---------------------------------------------------------------------------
  {
    id: 'kralji-interview',
    once: true,
    title: 'Intervju za Kralje ulice',
    text: 'Časopis Kralji ulice prosi župana za intervju. Prvo vprašanje: »Koliko stane najemnina v Ljubljani?«',
    options: [
      {
        label: 'Odgovori iskreno',
        effect: { propaganda: -2, happy: 1 },
        news: 'Župan je priznal, da ne ve, koliko stane najemnina. Intervju je postal najbolj bran članek leta.',
        next: { id: 'kralji-honest', in: 3 },
      },
      {
        label: 'Pošlji izjavo za javnost',
        effect: { propaganda: 3 },
        news: 'Župan je poslal izjavo na dveh straneh. Uredništvo jo je objavilo v celoti – z opombami.',
        next: { id: 'kralji-factcheck', in: 3 },
      },
    ],
  },
  {
    id: 'kralji-honest',
    chain: true,
    title: 'Odziv bralcev',
    text: 'Po iskrenem intervjuju bralci predlagajo, da bi župan en dan sam prodajal Kralje ulice na Prešernovem trgu.',
    options: [
      {
        label: 'Prodajaj en dan',
        effect: { propaganda: 6, happy: 3, budget: -1000 },
        news: 'Župan je prodal 14 izvodov. Prodajalec ob njem 140. Župan pravi, da se je veliko naučil.',
      },
      {
        label: 'Ni časa',
        effect: { propaganda: -2 },
        news: 'Župan ni imel časa. Kralji ulice so objavili njegov urnik za tisti dan: kosilo, kosilo, sestanek o kosilu.',
      },
    ],
  },
  {
    id: 'kralji-factcheck',
    chain: true,
    title: 'Preverjanje dejstev',
    text: 'Kralji ulice so preverili županovo izjavo. Od desetih trditev sta resnični dve, ena je »delno resnična«, sedem jih je »optimističnih«.',
    options: [
      {
        label: 'Priznaj napake',
        effect: { propaganda: -2, affair: -3, happy: 2 },
        news: 'Župan je priznal, da je bila izjava »preveč optimistična«. Kralji ulice so mu podelili nagrado za iskrenost. Drugo leto.',
      },
      {
        label: 'Napadi časopis',
        effect: { affair: 6, happy: -3, propaganda: 2 },
        news: 'Župan je dejal, da so Kralji ulice »pristranski«. Naklada se je potrojila.',
      },
    ],
  },

  // --- Metelkova ------------------------------------------------------------------------------
  {
    id: 'metelkova-investor',
    once: true,
    title: 'Večni Beton hoče Metelkovo',
    text: 'Gradbeno podjetje Večni Beton d.o.o. ponuja 60.000 € za zemljišče Metelkove. Načrt: »butični hotel z avtentičnim alternativnim vzdušjem«.',
    options: [
      {
        label: 'Prodaj',
        effect: { budget: 60000, secret: 5000, affair: 6, happy: -4, envy: 3 },
        news: 'Metelkova je prodana. Večni Beton je že naročil grafite – pri agenciji, s fakturo.',
        next: { id: 'metelkova-squat', in: 2 },
      },
      {
        label: 'Metelkova ni naprodaj',
        effect: { budget: -10000, happy: 3, propaganda: 3 },
        news: 'Mesto je Metelkovo zaščitilo in plačalo novo streho. Prvič v zgodovini ne pušča.',
        next: { id: 'metelkova-heritage', in: 4 },
      },
    ],
  },
  {
    id: 'metelkova-squat',
    chain: true,
    title: 'Metelkova se ne da',
    text: 'Na Metelkovi so se zabarikadirali umetniki, študenti in pol mestnega sveta. Bagerji Večnega Betona čakajo pred vrati.',
    options: [
      {
        label: 'Pošlji policijo',
        effect: { affair: 10, happy: -6, envy: 4 },
        news: 'Policija je ob Metelkovi stala tri dni. Na koncu so poslušali koncert in odšli. Bagerji tudi.',
      },
      {
        label: 'Razveljavi prodajo',
        effect: { budget: -65000, happy: 5, propaganda: 4 },
        news: 'Mesto je odkupilo Metelkovo nazaj. Za 65.000 €. Večni Beton je zaslužil 5.000 € in eno dobro zgodbo.',
      },
    ],
  },
  {
    id: 'metelkova-heritage',
    chain: true,
    title: 'Metelkova kot dediščina',
    text: 'Ministrstvo za kulturo ponuja denar za obnovo Metelkove, če postane »urejena kulturna četrt«. Z urnikom in hišnim redom.',
    options: [
      {
        label: 'Vzemi denar',
        effect: { budget: 20000, happy: -2, propaganda: 3 },
        news: 'Metelkova je urejena kulturna četrt. Hišni red visi na vratih, prekrit z grafiti.',
      },
      {
        label: 'Naj ostane divja',
        effect: { happy: 3, propaganda: 2 },
        news: 'Metelkova ostaja, kakršna je. Ministrstvo je denar dalo Mariboru, ki zdaj gradi »svojo Metelkovo«.',
      },
    ],
  },
];
