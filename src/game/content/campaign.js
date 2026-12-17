// The election campaign (Slovenian player-facing text): promises, the opponent's attacks and the TV
// debate. The opponent is always one of the game's fictional citizens.

/** Promise texts; {project}, {district}, {what}, {rate} are filled in campaign.js. */
export const PROMISE_TEXTS = {
  tax: { icon: '💶', label: 'Davek ne bo višji od {rate}', made: 'Župan obljublja: davek ne bo višji od {rate}. Volivci so si zapisali.' },
  debt: { icon: '🏦', label: 'Mesto ne bo šlo v minus', made: 'Župan obljublja: proračun ne bo v minusu. Računovodkinja je to slišala prvič.' },
  project: { icon: '🏗️', label: '»{project}« bo končan v tem mandatu', made: 'Župan obljublja: »{project}« bo končan v naslednjem mandatu. Gradbinci so se nasmehnili.' },
  wish: { icon: '⭐', label: '{District} dobi: {what}', made: 'Župan obljublja {loc}: {what}. Četrtna skupnost je pripravila šampanjec – za pozneje.' },
  clean: { icon: '🧽', label: 'Mesto brez grafitov', made: 'Župan obljublja mesto brez grafitov. Dragonsi so kupili nove sprejeve.' },
};

export const PROMISE_NEWS = {
  kept: [
    'Obljuba izpolnjena: {label}. Novinarji so preverili dvakrat, ker niso verjeli.',
    'Župan je držal besedo: {label}. Opozicija išče, kje je trik.',
  ],
  broken: [
    'Obljuba prelomljena: {label}. Opozicija je izjavo uokvirila in jo obesila v štabu.',
    'Spomnite se obljube »{label}«? Volivci se je. Župan se ne.',
  ],
};

/** The opponent's monthly attack during the campaign, by the mayor's weak spot. */
export const ATTACKS = {
  debt: '{opponent}: »Župan je mesto zadolžil do vratu. Jaz bom prodal službeni avto. Najprej njegovega.«',
  graffiti: '{opponent}: »Poglejte fasade! Pod tem županom je mesto ena sama pobarvanka.«',
  wishes: '{opponent}: »{District} že leta čaka. Župan ima čas samo za trakove.«',
  affair: '{opponent}: »Koliko bratrancev ima pravzaprav župan? Jaz jih imam nič. Skoraj.«',
  promises: '{opponent}: »Župan je obljubil »{label}«. Jaz ne obljubljam ničesar. Zato bom tudi vse izpolnil.«',
  late: '{opponent}: »»{project}« zamuja. Še malo in ga bodo dokončali naši vnuki.«',
  none: '{opponent}: »Župan je čisto v redu. Ampak dolgočasen. Mesto potrebuje nekoga z več … karizme.«',
};

// The TV debate, the month before the vote: an opening question, one about the mayor's weak spot, and the
// closing word. Each has an honest, a populist and an attacking answer. These are `chain` cards: the
// campaign queues them (campaign.js), they never come at random.
const answers = (honest, populist, attack) => [
  { label: 'Iskreno', effect: { happy: 2, affair: -2 }, news: honest },
  { label: 'Populistično', effect: { propaganda: 5, envy: 1 }, news: populist },
  { label: 'Napadi protikandidata', effect: { propaganda: 3, happy: -1 }, news: attack },
];

const debate = (id, title, text, opts) => ({ id, chain: true, debate: true, title, text, options: answers(...opts) });

export const DEBATE_CARDS = [
  debate('debate-open', 'TV soočenje: uvod', 'Voditeljica: »Gospod župan, v eni povedi: zakaj bi vas ljudje izvolili še enkrat?« {opponent} se že smehlja.', [
    'Župan je priznal, da ni naredil vsega. Gledalci so bili tako presenečeni, da so pozabili preklopiti program.',
    'Župan je obljubil »mesto, kot ga še ni bilo«. Nihče ni vprašal, kaj to pomeni.',
    'Župan je opozoril, da {opponent} še nikoli ni vodil ničesar. {opponent} je odvrnil, da župan tudi ne.',
  ]),
  debate('debate-debt', 'TV soočenje: dolg', 'Voditeljica: »Mesto je v minusu. Kdo bo to plačal?« {opponent} drži v rokah izpisek z banke.', [
    'Župan je priznal dolg in pokazal načrt odplačila. Na treh straneh. Gledalci so ga prebrali celega.',
    'Župan je izjavil, da »dolg ni dolg, ampak naložba v prihodnost«. Banka se ni strinjala.',
    'Župan je dejal, da je dolg podedoval. Od prejšnjega župana. Ki je bil on.',
  ]),
  debate('debate-graffiti', 'TV soočenje: grafiti', 'Voditeljica pokaže fotografijo fasade, polne grafitov. »To je naše mesto, gospod župan?«', [
    'Župan je priznal, da je čiščenje zamujalo. In da je en zmaj pravzaprav kar lep.',
    'Župan je obljubil »ničelno toleranco in hkrati svobodo izražanja«. Oboje do petka.',
    'Župan je namignil, da {opponent} navija za Dragonse. {opponent} je to zanikal v zelenem šalu.',
  ]),
  debate('debate-wishes', 'TV soočenje: četrti', 'Voditeljica: »Nekatere četrti čakajo na vrtec, šolo, karkoli – že cel mandat. Zakaj?«', [
    'Župan je naštel, kaj je zgrajeno in kaj ne. Seznam je bil dolg, a pošten.',
    'Župan je vsaki četrti obljubil vse. Dvakrat.',
    'Župan je dejal, da {opponent} ne ve niti, kje so četrti. {opponent} je nato zamenjal Vič in Rožnik.',
  ]),
  debate('debate-affair', 'TV soočenje: bratranci', 'Voditeljica: »Govori se o bratrancu in razpisih. Bi to komentirali?« V studiu je tiho.', [
    'Župan je priznal, da bratranec obstaja. In da ne bo več delal za mesto. Do volitev.',
    'Župan je izjavil, da »v tem mestu nihče nima bratranca«. Polovica gledalcev je poklicala svoje.',
    'Župan je razkril, da ima {opponent} svaka v gradbeništvu. {opponent} je razkril dva župana.',
  ]),
  debate('debate-promises', 'TV soočenje: obljube', 'Voditeljica prebere županove obljube izpred štirih let. Ena ni izpolnjena. »Kaj se je zgodilo?«', [
    'Župan je priznal, da obljube ni izpolnil, in povedal zakaj. Gledalci so cenili, da ni krivil vremena.',
    'Župan je obljubil, da bo staro obljubo izpolnil skupaj z dvema novima.',
    'Župan je dejal, da {opponent} sploh ne obljublja ničesar. {opponent} je obljubil, da bo to spremenil.',
  ]),
  debate('debate-vision', 'TV soočenje: vizija', 'Voditeljica: »Kakšna bo Ljubljana čez deset let?« {opponent} odgovori prvi: »Boljša. Z mano.«', [
    'Župan je opisal mesto s tramvajem, parki in manj kolonami. Zvenelo je skoraj uresničljivo.',
    'Župan je obljubil metro, morje in olimpijske igre. V tem vrstnem redu.',
    'Župan je dejal, da je {opponent} čez deset let videl samo še v Mariboru.',
  ]),
  debate('debate-close', 'TV soočenje: zadnja beseda', 'Minuta za zaključno besedo. Kamera je na županu. {opponent} si popravlja kravato.', [
    'Župan se je volivcem zahvalil in rekel, da bo spoštoval njihovo odločitev. Tudi če bo napačna.',
    'Župan je obljubil brezplačno parkiranje za vse. Za vedno. Od ponedeljka.',
    'Župan je porabil minuto za to, kar je narobe s protikandidatom. Ostalo mu je še pol.',
  ]),
];
