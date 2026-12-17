// Dilemma cards that only make sense in a big city (Slovenian player-facing text). Same format
// as content/dilemmas.js. All people, firms and associations are fictional.

export const CITY_DILEMMAS = [
  {
    id: 'tourist-flats',
    title: 'Apartmaji v starem mestu',
    text: 'V Centru je vsako tretje stanovanje turistični apartma. Stanovalci pravijo, da sosede spoznajo samo še po kovčkih.',
    districtName: 'Center',
    options: [
      {
        label: 'Omeji apartmaje',
        effect: { budget: -6000, districtHappy: 8 },
        news: 'Mesto je omejilo turistične apartmaje. Lastniki so ustanovili društvo, stanovalci so prvič po letih slišali tišino.',
        later: [{ in: 3, effect: { happy: 2 }, news: 'V Center so se vrnile prve družine. Ena je celo našla parkirno mesto.' }],
      },
      {
        label: 'Turizem prinaša denar',
        effect: { budget: 10000, districtHappy: -8, envy: 2 },
        news: 'Apartmaji ostanejo. Turistična taksa se lepo nabira, stanovalci pa se selijo na Vič.',
      },
    ],
  },
  {
    id: 'garage-square',
    title: 'Garaža pod trgom',
    text: 'Podjetje Parkiraj&Pozabi bi pod trgom {loc} zgradilo podzemno garažo. Trg bodo »za nekaj časa« razkopali.',
    district: 'random',
    options: [
      {
        label: 'Kopljite',
        effect: { budget: 8000, districtHappy: -6, propaganda: 2 },
        news: 'Trg {loc} je jama. Arheologi so našli rimski zid, dva kovanca in bratrančev telefon.',
        later: [
          {
            in: 4,
            chance: 0.6,
            effect: { districtHappy: 10 },
            news: 'Garaža {loc} je odprta. Prvo uro je parkiranje zastonj, drugo stane kot kosilo.',
            elseEffect: { districtHappy: -6, affair: 6 },
            elseNews: 'Garaža {loc} zamuja. Na gradbišču so našli še en rimski zid. In račun brez žiga.',
          },
        ],
      },
      {
        label: 'Trg ostane trg',
        effect: { happy: 2 },
        news: 'Trg {loc} ostane, kakršen je: s klopmi, golobi in avtomobili, parkiranimi na pločniku.',
      },
    ],
  },
  {
    id: 'river-bars',
    title: 'Glasba ob Ljubljanici',
    text: 'Lokali na nabrežju igrajo do treh zjutraj. Stanovalci zahtevajo tišino, gostinci pa grozijo, da se preselijo v Maribor.',
    districtName: 'Center',
    season: 'summer',
    options: [
      {
        label: 'Glasba do polnoči',
        effect: { districtHappy: 6, budget: -2000, envy: 2 },
        news: 'Nabrežje ob polnoči utihne. Mladi so preselili zabavo na Šmarno goro. Z zvočniki.',
      },
      {
        label: 'Mesto, ki živi',
        effect: { districtHappy: -6, happy: 3, budget: 4000 },
        news: 'Lokali igrajo do jutra. Turisti so navdušeni, stanovalci kupujejo čepke za ušesa na debelo.',
      },
    ],
  },
  {
    id: 'culture-society',
    title: 'Kulturno društvo Prazna kocka',
    text: 'Društvo Prazna kocka prosi za denar za umetniški projekt »Praznina mesta«. Predsednik društva je, po naključju, bratrančev svak.',
    options: [
      {
        label: 'Podpri umetnost',
        effect: { budget: -8000, secret: 3000, affair: 5 },
        news: 'Projekt »Praznina mesta« je odprt. Gre za prazen prostor. Kritiki so ga pohvalili, davkoplačevalci manj.',
        later: [{ in: 2, chance: 0.5, effect: { affair: 8 }, news: 'Novinarji so ugotovili, da je bila praznina zelo draga. In polna bratrancev.' }],
      },
      {
        label: 'Zavrni',
        effect: { happy: 1 },
        news: 'Društvo je zavrnitev razglasilo za performans. Ta je bil zastonj.',
      },
    ],
  },
  {
    id: 'startup-factory',
    title: 'Startup v stari tovarni',
    text: 'Mladi podjetniki bi v stari tovarni {loc} odprli startup. Hočejo prostor zastonj in obljubljajo »disrupcijo«.',
    districtName: 'Moste',
    options: [
      {
        label: 'Dajte jim ključe',
        effect: { budget: -3000, districtHappy: 4, propaganda: 3 },
        news: 'Startup {loc} je odprt. Imajo namizni tenis, kavo iz Etiopije in še nobene stranke.',
        later: [
          {
            in: 5,
            chance: 0.4,
            effect: { budget: 20000, districtHappy: 6 },
            news: 'Startup {loc} je kupilo tuje podjetje! Prvič v zgodovini je tovarna {loc} spet nekaj prodala.',
            elseNews: 'Startup {loc} je »pivotiral«. Zdaj prodaja nogavice. Prek aplikacije.',
          },
        ],
      },
      {
        label: 'Prodaj tovarno',
        effect: { budget: 15000, districtHappy: -5 },
        news: 'Tovarno {loc} je kupil investitor. Načrti so skrivnost, ograja pa je že visoka tri metre.',
      },
    ],
  },
  {
    id: 'city-mascot',
    title: 'Nova podoba zmaja',
    text: 'Agencija Kreativni Kaos bi mestnemu zmaju naredila »sodobnejšo podobo«. Predlog: zmaj z očali in kolesom.',
    options: [
      {
        label: 'Moderniziraj zmaja',
        effect: { budget: -12000, propaganda: 5, happy: -2 },
        news: 'Novi zmaj je predstavljen. Polovica mesta ga sovraži, druga polovica ga že ima na majici.',
      },
      {
        label: 'Zmaj je dober tak',
        effect: { happy: 2 },
        news: 'Zmaj ostane star in zelen. Agencija je ponudbo poslala Mariboru – za njihovega zmaja, ki ga nimajo.',
      },
    ],
  },
  {
    id: 'student-dorm',
    title: 'Študentski dom',
    text: 'Študenti {loc} spijo po štirje v sobi. Univerza predlaga nov dom, sosedje pa se bojijo zabav.',
    districtName: 'Bežigrad',
    options: [
      {
        label: 'Zgradimo dom',
        effect: { budget: -15000, districtHappy: -3, happy: 3 },
        news: 'Študentski dom {loc} raste. Sosedje so že kupili čepke, študenti pa nov hladilnik za pivo.',
        later: [{ in: 3, effect: { propaganda: 4 }, news: 'Študenti so županu v zahvalo spekli torto. Na njej je pisalo »Hvala za Wi-Fi«.' }],
      },
      {
        label: 'Naj si najdejo stanovanje',
        effect: { happy: -2, districtHappy: 3 },
        news: 'Študenti iščejo sobe. Za 600 € na mesec dobijo kavč, z razgledom na drug kavč.',
      },
    ],
  },
  {
    id: 'river-swim',
    title: 'Kopanje v Ljubljanici',
    text: 'Aktivisti hočejo kopališče kar v Ljubljanici. Pravijo, da je voda čista. Ribe se niso izrekle.',
    season: 'summer',
    options: [
      {
        label: 'Odpri kopališče',
        effect: { budget: -9000, happy: 4, propaganda: 3 },
        news: 'Mestno kopališče v Ljubljanici je odprto. Prvi kopalec je skočil s Tromostovja, drugi ga je rešil.',
        later: [
          {
            in: 1,
            chance: 0.3,
            effect: { happy: -5, affair: 4 },
            news: 'Kopališče v Ljubljanici so zaprli. V vodi so našli kolo, dva skiroja in poročilo o kakovosti vode.',
          },
        ],
      },
      {
        label: 'Raje ne',
        effect: { happy: -1 },
        news: 'Kopanja ne bo. Aktivisti so v znak protesta zaplavali v kopalkah po Slovenski.',
      },
    ],
  },
  {
    id: 'marathon',
    title: 'Ljubljanski maraton',
    text: 'Maraton bo ves dan zaprl mestne ceste. Tekači so navdušeni, vozniki manj.',
    yearly: 9,
    options: [
      {
        label: 'Zapri vse ceste',
        effect: { budget: 5000, propaganda: 4, envy: 2 },
        news: 'Maraton je uspel. 20.000 tekačev, 200.000 jeznih voznikov in en župan, ki je pretekel 200 metrov.',
      },
      {
        label: 'Samo pol ceste',
        effect: { happy: -2, budget: 2000 },
        news: 'Tekači so tekli med avtomobili. Zmagal je dostavljavec pic, ki je samo iskal naslov.',
      },
    ],
  },
  {
    id: 'cousin-annex',
    title: 'Bratranec hoče aneks',
    text: 'Bratrančevo podjetje sporoča, da je gradbišče »zahtevnejše od pričakovanj«. Za hitrejše delo hoče aneks.',
    when: (s) => (s.projects || []).some((r) => r.phase === 'building' && r.contractor === 'cousin'),
    options: [
      {
        label: 'Podpiši aneks',
        effect: { budget: -15000, secret: 5000, affair: 5 },
        news: 'Aneks je podpisan. Gradbišče je dobilo novo tablo, na kateri piše »Dela potekajo po načrtu«.',
      },
      {
        label: 'Pogodba je pogodba',
        effect: { affair: -2, modifier: { key: 'cousin-offended', label: 'Bratranec užaljen', months: 3, blockLever: 'cousin' } },
        news: 'Bratranec je užaljen. Delavci so si vzeli »tehnološki odmor«. Za nedoločen čas.',
      },
    ],
  },
  {
    id: 'ice-cream-kiosk',
    title: 'Kiosk na Tromostovju',
    text: 'Sladoledarna Ledena kraljica bi na Tromostovju postavila kiosk. Ponuja najemnino in sladoled za ves mestni svet.',
    districtName: 'Center',
    options: [
      {
        label: 'Postavi kiosk',
        effect: { budget: 6000, districtHappy: -3, secret: 1000 },
        news: 'Kiosk stoji. Turisti so navdušeni, Plečnik bi se obrnil v grobu – a samo do vanilije.',
      },
      {
        label: 'Plečnik ne bi dovolil',
        effect: { districtHappy: 3, propaganda: 1 },
        news: 'Kiosk ne bo stal na Tromostovju. Postavili so ga tik ob njem. Razlika je pol metra.',
      },
    ],
  },
  {
    id: 'traffic-lights',
    title: 'Pametni semaforji',
    text: 'Podjetje Zelena Luč d.o.o. ponuja »pametne« semaforje, ki naj bi odpravili kolone. Ponudba je pametna predvsem za njih.',
    options: [
      {
        label: 'Kupi pametne semaforje',
        effect: { budget: -20000, propaganda: 3 },
        news: 'Pametni semaforji so nameščeni. Zdaj vsi hkrati kažejo rdečo, a zelo inteligentno.',
        later: [
          {
            in: 3,
            chance: 0.5,
            effect: { happy: 5 },
            news: 'Kolone na Celovški so krajše! Strokovnjaki ne vedo, zakaj. Morda zaradi dopustov.',
            elseEffect: { happy: -4 },
            elseNews: 'Pametni semaforji so se posodobili in zdaj kažejo samo še oranžno. Kolone so daljše.',
          },
        ],
      },
      {
        label: 'Stari semaforji so dobri',
        effect: { happy: -1 },
        news: 'Semaforji ostanejo neumni. Kolone tudi.',
      },
    ],
  },
  {
    id: 'legal-wall',
    title: 'Zid za grafite',
    text: 'Dragonsi so spet narisali grafite po fasadah {loc}. Mladinski center predlaga legalni zid, policija pa ničelno toleranco.',
    district: 'random',
    when: (s) => (s.graffiti || []).length >= 2 || s.fansRestless > 0,
    options: [
      {
        label: 'Legalni zid',
        effect: { budget: -5000, happy: 2, modifier: { key: 'legal-wall', label: 'Legalni zid za grafite', months: 12 } },
        news: 'Mesto ima legalni zid za grafite. Prvi grafit na njem: »Prepovedano risati«.',
      },
      {
        label: 'Ničelna toleranca',
        effect: { budget: -4000, districtHappy: 3, envy: 1, modifier: { key: 'zero-tolerance', label: 'Ničelna toleranca do grafitov', months: 6, monthlyBudget: -1000 } },
        news: 'Redarji zdaj ponoči patruljirajo ob fasadah. Ujeli so dva grafitarja in enega izgubljenega turista.',
      },
    ],
  },
  {
    id: 'night-shelter',
    title: 'Zavetišče za zimo',
    text: 'Prodajalci Kraljev ulice opozarjajo, da je zunaj −10 °C in da zavetišče nima prostora. Predlagajo novo prenočišče {loc}.',
    district: 'random',
    season: 'winter',
    options: [
      {
        label: 'Odpri zavetišče',
        effect: { budget: -15000, happy: 3, districtHappy: -4, propaganda: 2 },
        news: 'Zavetišče {loc} je odprto. Sosedje so najprej protestirali, potem pa prinesli čaj in odeje.',
      },
      {
        label: 'Ni prostora',
        effect: { happy: -3, affair: 3 },
        news: 'Zavetišča ne bo. Kralji ulice so na naslovnico dali fotografijo mestnega proračuna za ognjemet.',
      },
    ],
  },
  {
    id: 'metelkova-noise',
    title: 'Hrup z Metelkove',
    text: 'Sosedje Metelkove se pritožujejo: koncerti do jutra, bobni ob štirih. Mladi pravijo, da je to kultura in da sosedje ne razumejo jazza.',
    districtName: 'Center',
    season: 'summer',
    options: [
      {
        label: 'Kultura ostane',
        effect: { happy: 3, districtHappy: -4 },
        news: 'Metelkova ostaja glasna. Sosedje so ustanovili svoj bend, da bi preglasili bobne.',
      },
      {
        label: 'Policijska ura ob 2h',
        effect: { districtHappy: 4, happy: -3, envy: 2 },
        news: 'Na Metelkovi je zdaj policijska ura. Koncerti se končajo ob dveh, zabave pa se nadaljujejo na Tromostovju.',
      },
    ],
  },

  // --- Trouble on a building site (queued when a project reaches its second stage) -----------------
  {
    id: 'site-roman',
    chain: true,
    site: true,
    title: 'Rimljani na gradbišču',
    text: 'Bagerji na gradbišču »{project}« so zadeli rimski zid. Arheologi so že tu – z lopaticami in brez roka.',
    options: [
      {
        label: 'Naj arheologi kopljejo',
        effect: { budget: -5000, propaganda: 3, projectDelay: 2 },
        news: 'Arheologi so na gradbišču »{project}« našli rimsko cesto, dva vrča in en pokrov kanalizacije iz leta 1974.',
      },
      {
        label: 'Zalij z betonom',
        effect: { affair: 5 },
        news: 'Rimski zid na gradbišču »{project}« je pod betonom. Uradno ga ni bilo.',
        later: [{ in: 2, chance: 0.4, effect: { affair: 6, happy: -2 }, news: 'Delavec je objavil fotografijo rimskega zidu pod betonom. Arheologi so v solzah, novinarji v transu.' }],
      },
    ],
  },
  {
    id: 'site-bomb',
    chain: true,
    site: true,
    title: 'Bomba pod gradbiščem',
    text: 'Na gradbišču »{project}« so našli neeksplodirano bombo iz druge svetovne vojne. Bagerist pravi, da je »čisto mirna«.',
    options: [
      {
        label: 'Evakuiraj sosesko',
        effect: { districtHappy: -3, propaganda: 2, projectDelay: 1 },
        news: 'Pirotehniki so bombo odstranili. Sosedje so pol dneva preživeli v parku. Nekateri bi radi še enkrat.',
      },
      {
        label: 'Delajte previdno',
        effect: { affair: 3 },
        news: 'Delavci so bombo previdno odložili ob ograjo. Zdaj jo vsi obidejo v velikem loku.',
        later: [{ in: 1, chance: 0.3, effect: { affair: 8, districtHappy: -6 }, news: 'Policija je ob ograji gradbišča našla bombo. Župan je izjavil, da je »šlo za umetniško instalacijo«.' }],
      },
    ],
  },
  {
    id: 'site-overtime',
    chain: true,
    site: true,
    title: 'Delavci hočejo nadure',
    text: 'Delavci na gradbišču »{project}« zahtevajo plačilo nadur. Brez njih ob sobotah ne bodo več prišli.',
    options: [
      {
        label: 'Plačaj nadure',
        effect: { budget: -8000, projectBoost: 1 },
        news: 'Nadure so plačane. Na gradbišču »{project}« zdaj delajo tudi ob sobotah – in pojejo.',
      },
      {
        label: 'Ni denarja',
        effect: { projectDelay: 2, happy: -1 },
        news: 'Delavci na gradbišču »{project}« so začeli »delati po pravilih«. Pravila so zelo počasna.',
      },
    ],
  },
  {
    id: 'site-water',
    chain: true,
    site: true,
    title: 'Podtalnica',
    text: 'Na gradbišču »{project}« so zadeli podtalnico. Gradbena jama je zdaj bazen, ki ga ni nihče naročil.',
    options: [
      {
        label: 'Kupi črpalke',
        effect: { budget: -6000 },
        news: 'Črpalke na gradbišču »{project}« delajo noč in dan. Voda teče v Ljubljanico, ribe so zadovoljne.',
      },
      {
        label: 'Počakaj, da se posuši',
        effect: { projectDelay: 2, districtHappy: 1 },
        news: 'Gradbena jama »{project}« je poleti postala neuradno kopališče. Reševalca ni, je pa sladoled.',
      },
    ],
  },
];

/** Problem cards that a building site can bring (see projects.js). */
export const SITE_CARDS = CITY_DILEMMAS.filter((c) => c.site).map((c) => c.id);
