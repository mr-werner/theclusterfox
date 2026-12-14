// Verbs for the conjugation drills. Regular verbs need only their
// infinitive and participle; the rest list what's irregular.
//   du, er   present-tense forms that change the stem (fahren: fährst, fährt)
//   present  a whole present table, for sein, haben, the modals and so on
//   prat     the simple past ich-form when it isn't stem + -te (fuhr, brachte)
//   part     past participle
//   aux      h (haben) or s (sein) in the perfect
//   sep      a separable verb: drilled in the perfect only
//   base     for a separable verb whose base verb isn't in this list: its
//            irregular du/er/prat forms (einladen: lädst, lädt, lud)
//   level    when it turns up in the path

export const PERSONS = [
  { id: "ich", label: "ich" },
  { id: "du", label: "du" },
  { id: "er", label: "er / sie / es" },
  { id: "wir", label: "wir" },
  { id: "ihr", label: "ihr" },
  { id: "sie", label: "sie / Sie" },
];

// The pronoun a drill shows for a person. sie can be she or they, and Sie
// is formal you, so those always say which one is meant; ihr (you all) too,
// since ihr is also "her".
const CUES = {
  er: ["er", "sie (she)", "es"],
  ihr: ["ihr (you all)"],
  sie: ["sie (they)", "Sie (you, formal)"],
};
export const pronounCue = (id, rng = Math.random) => {
  const options = CUES[id] ?? [id];
  return options[Math.floor(rng() * options.length)];
};
/** The pronoun as spoken or typed, without the (she)/(they) note. */
export const barePronoun = cue => cue.replace(/\s*\(.*\)$/, "");

export const verbs = [
  { inf: "sein", en: "to be", present: ["bin", "bist", "ist", "sind", "seid", "sind"], prat: "war", part: "gewesen", aux: "s", level: "A1" },
  { inf: "haben", en: "to have", present: ["habe", "hast", "hat", "haben", "habt", "haben"], prat: "hatte", part: "gehabt", aux: "h", level: "A1" },
  { inf: "werden", en: "to become", present: ["werde", "wirst", "wird", "werden", "werdet", "werden"], prat: "wurde", part: "geworden", aux: "s", level: "A2" },
  { inf: "wissen", en: "to know (a fact)", present: ["weiß", "weißt", "weiß", "wissen", "wisst", "wissen"], prat: "wusste", part: "gewusst", aux: "h", level: "A1" },
  { inf: "können", en: "can; to be able to", present: ["kann", "kannst", "kann", "können", "könnt", "können"], prat: "konnte", part: "gekonnt", aux: "h", modal: true, level: "A1" },
  { inf: "müssen", en: "must; to have to", present: ["muss", "musst", "muss", "müssen", "müsst", "müssen"], prat: "musste", part: "gemusst", aux: "h", modal: true, level: "A1" },
  { inf: "wollen", en: "to want to", present: ["will", "willst", "will", "wollen", "wollt", "wollen"], prat: "wollte", part: "gewollt", aux: "h", modal: true, level: "A1" },
  { inf: "dürfen", en: "may; to be allowed to", present: ["darf", "darfst", "darf", "dürfen", "dürft", "dürfen"], prat: "durfte", part: "gedurft", aux: "h", modal: true, level: "A1" },
  { inf: "sollen", en: "should; to be supposed to", present: ["soll", "sollst", "soll", "sollen", "sollt", "sollen"], prat: "sollte", part: "gesollt", aux: "h", modal: true, level: "A1" },
  { inf: "mögen", en: "to like", present: ["mag", "magst", "mag", "mögen", "mögt", "mögen"], prat: "mochte", part: "gemocht", aux: "h", modal: true, level: "A1" },
  { inf: "machen", en: "to make; to do", part: "gemacht", aux: "h", level: "A1" },
  { inf: "spielen", en: "to play", part: "gespielt", aux: "h", level: "A1" },
  { inf: "wohnen", en: "to live (reside)", part: "gewohnt", aux: "h", level: "A1" },
  { inf: "kaufen", en: "to buy", part: "gekauft", aux: "h", level: "A1" },
  { inf: "lernen", en: "to learn", part: "gelernt", aux: "h", level: "A1" },
  { inf: "arbeiten", en: "to work", part: "gearbeitet", aux: "h", level: "A1" },
  { inf: "warten", en: "to wait", part: "gewartet", aux: "h", level: "A1" },
  { inf: "kochen", en: "to cook", part: "gekocht", aux: "h", level: "A1" },
  { inf: "hören", en: "to hear; to listen", part: "gehört", aux: "h", level: "A1" },
  { inf: "fragen", en: "to ask", part: "gefragt", aux: "h", level: "A1" },
  { inf: "sagen", en: "to say", part: "gesagt", aux: "h", level: "A1" },
  { inf: "brauchen", en: "to need", part: "gebraucht", aux: "h", level: "A1" },
  { inf: "kosten", en: "to cost", part: "gekostet", aux: "h", level: "A1" },
  { inf: "tanzen", en: "to dance", part: "getanzt", aux: "h", level: "A1" },
  { inf: "reisen", en: "to travel", part: "gereist", aux: "s", level: "A1" },
  { inf: "studieren", en: "to study (at university)", part: "studiert", aux: "h", level: "A1" },
  { inf: "öffnen", en: "to open", part: "geöffnet", aux: "h", level: "A2" },
  { inf: "glauben", en: "to believe", part: "geglaubt", aux: "h", level: "A1" },
  { inf: "zeigen", en: "to show", part: "gezeigt", aux: "h", level: "A1" },
  { inf: "suchen", en: "to look for", part: "gesucht", aux: "h", level: "A1" },
  { inf: "lieben", en: "to love", part: "geliebt", aux: "h", level: "A1" },
  { inf: "leben", en: "to live (be alive)", part: "gelebt", aux: "h", level: "A1" },
  { inf: "zahlen", en: "to pay", part: "gezahlt", aux: "h", level: "A1" },
  { inf: "bezahlen", en: "to pay (for)", part: "bezahlt", aux: "h", level: "A1" },
  { inf: "besuchen", en: "to visit", part: "besucht", aux: "h", level: "A1" },
  { inf: "putzen", en: "to clean", part: "geputzt", aux: "h", level: "A1" },
  { inf: "duschen", en: "to shower", part: "geduscht", aux: "h", level: "A1" },
  { inf: "rauchen", en: "to smoke", part: "geraucht", aux: "h", level: "A1" },
  { inf: "parken", en: "to park", part: "geparkt", aux: "h", level: "A1" },
  { inf: "erklären", en: "to explain", part: "erklärt", aux: "h", level: "A2" },
  { inf: "erzählen", en: "to tell (a story)", part: "erzählt", aux: "h", level: "A2" },
  { inf: "antworten", en: "to answer", part: "geantwortet", aux: "h", level: "A2" },
  { inf: "heißen", en: "to be called", prat: "hieß", part: "geheißen", aux: "h", level: "A1" },
  { inf: "kommen", en: "to come", prat: "kam", part: "gekommen", aux: "s", level: "A1" },
  { inf: "gehen", en: "to go; to walk", prat: "ging", part: "gegangen", aux: "s", level: "A1" },
  { inf: "trinken", en: "to drink", prat: "trank", part: "getrunken", aux: "h", level: "A1" },
  { inf: "schreiben", en: "to write", prat: "schrieb", part: "geschrieben", aux: "h", level: "A1" },
  { inf: "finden", en: "to find", prat: "fand", part: "gefunden", aux: "h", level: "A1" },
  { inf: "bleiben", en: "to stay", prat: "blieb", part: "geblieben", aux: "s", level: "A1" },
  { inf: "schwimmen", en: "to swim", prat: "schwamm", part: "geschwommen", aux: "s", level: "A1" },
  { inf: "singen", en: "to sing", prat: "sang", part: "gesungen", aux: "h", level: "A1" },
  { inf: "verstehen", en: "to understand", prat: "verstand", part: "verstanden", aux: "h", level: "A1" },
  { inf: "beginnen", en: "to begin", prat: "begann", part: "begonnen", aux: "h", level: "A2" },
  { inf: "denken", en: "to think", prat: "dachte", part: "gedacht", aux: "h", level: "A2" },
  { inf: "bringen", en: "to bring", prat: "brachte", part: "gebracht", aux: "h", level: "A2" },
  { inf: "kennen", en: "to know (be familiar with)", prat: "kannte", part: "gekannt", aux: "h", level: "A1" },
  { inf: "rufen", en: "to call", prat: "rief", part: "gerufen", aux: "h", level: "A2" },
  { inf: "liegen", en: "to lie (be lying)", prat: "lag", part: "gelegen", aux: "h", level: "A2" },
  { inf: "sitzen", en: "to sit (be sitting)", prat: "saß", part: "gesessen", aux: "h", level: "A2" },
  { inf: "stehen", en: "to stand", prat: "stand", part: "gestanden", aux: "h", level: "A2" },
  { inf: "fliegen", en: "to fly", prat: "flog", part: "geflogen", aux: "s", level: "A1" },
  { inf: "fahren", en: "to drive; to go (by vehicle)", du: "fährst", er: "fährt", prat: "fuhr", part: "gefahren", aux: "s", level: "A1" },
  { inf: "schlafen", en: "to sleep", du: "schläfst", er: "schläft", prat: "schlief", part: "geschlafen", aux: "h", level: "A1" },
  { inf: "laufen", en: "to run; to walk", du: "läufst", er: "läuft", prat: "lief", part: "gelaufen", aux: "s", level: "A1" },
  { inf: "tragen", en: "to carry; to wear", du: "trägst", er: "trägt", prat: "trug", part: "getragen", aux: "h", level: "A2" },
  { inf: "waschen", en: "to wash", du: "wäschst", er: "wäscht", prat: "wusch", part: "gewaschen", aux: "h", level: "A2" },
  { inf: "fallen", en: "to fall", du: "fällst", er: "fällt", prat: "fiel", part: "gefallen", aux: "s", level: "A2" },
  { inf: "halten", en: "to hold; to stop", du: "hältst", er: "hält", prat: "hielt", part: "gehalten", aux: "h", level: "A2" },
  { inf: "lassen", en: "to let; to leave", du: "lässt", er: "lässt", prat: "ließ", part: "gelassen", aux: "h", level: "A2" },
  { inf: "essen", en: "to eat", du: "isst", er: "isst", prat: "aß", part: "gegessen", aux: "h", level: "A1" },
  { inf: "geben", en: "to give", du: "gibst", er: "gibt", prat: "gab", part: "gegeben", aux: "h", level: "A1" },
  { inf: "helfen", en: "to help", du: "hilfst", er: "hilft", prat: "half", part: "geholfen", aux: "h", level: "A1" },
  { inf: "nehmen", en: "to take", du: "nimmst", er: "nimmt", prat: "nahm", part: "genommen", aux: "h", level: "A1" },
  { inf: "sprechen", en: "to speak", du: "sprichst", er: "spricht", prat: "sprach", part: "gesprochen", aux: "h", level: "A1" },
  { inf: "treffen", en: "to meet", du: "triffst", er: "trifft", prat: "traf", part: "getroffen", aux: "h", level: "A2" },
  { inf: "vergessen", en: "to forget", du: "vergisst", er: "vergisst", prat: "vergaß", part: "vergessen", aux: "h", level: "A2" },
  { inf: "lesen", en: "to read", du: "liest", er: "liest", prat: "las", part: "gelesen", aux: "h", level: "A1" },
  { inf: "sehen", en: "to see", du: "siehst", er: "sieht", prat: "sah", part: "gesehen", aux: "h", level: "A1" },
  { inf: "sterben", en: "to die", du: "stirbst", er: "stirbt", prat: "starb", part: "gestorben", aux: "s", level: "B1" },
  { inf: "bekommen", en: "to get; to receive", prat: "bekam", part: "bekommen", aux: "h", level: "A1" },
  { inf: "gewinnen", en: "to win", prat: "gewann", part: "gewonnen", aux: "h", level: "A2" },
  { inf: "verlieren", en: "to lose", prat: "verlor", part: "verloren", aux: "h", level: "A2" },
  { inf: "schließen", en: "to close; to shut", prat: "schloss", part: "geschlossen", aux: "h", level: "A2" },
  { inf: "ziehen", en: "to pull", prat: "zog", part: "gezogen", aux: "h", level: "A2" },
  { inf: "vergleichen", en: "to compare", prat: "verglich", part: "verglichen", aux: "h", level: "B1" },
  { inf: "empfehlen", en: "to recommend", du: "empfiehlst", er: "empfiehlt", prat: "empfahl", part: "empfohlen", aux: "h", level: "A2" },
  { inf: "werfen", en: "to throw", du: "wirfst", er: "wirft", prat: "warf", part: "geworfen", aux: "h", level: "A2" },
  { inf: "wachsen", en: "to grow", du: "wächst", er: "wächst", prat: "wuchs", part: "gewachsen", aux: "s", level: "B1" },
  { inf: "aufstehen", en: "to get up", sep: true, part: "aufgestanden", aux: "s", level: "A1" },
  { inf: "einkaufen", en: "to go shopping", sep: true, part: "eingekauft", aux: "h", level: "A1" },
  { inf: "anrufen", en: "to call (on the phone)", sep: true, part: "angerufen", aux: "h", level: "A1" },
  { inf: "fernsehen", en: "to watch TV", sep: true, part: "ferngesehen", aux: "h", level: "A1" },
  { inf: "ankommen", en: "to arrive", sep: true, part: "angekommen", aux: "s", level: "A2" },
  { inf: "einladen", en: "to invite", sep: true, base: { du: "lädst", er: "lädt", prat: "lud" }, part: "eingeladen", aux: "h", level: "A2" },
  { inf: "mitkommen", en: "to come along", sep: true, part: "mitgekommen", aux: "s", level: "A1" },
  { inf: "anfangen", en: "to start", sep: true, base: { du: "fängst", er: "fängt", prat: "fing" }, part: "angefangen", aux: "h", level: "A2" },
  { inf: "aussehen", en: "to look (appear)", sep: true, part: "ausgesehen", aux: "h", level: "A2" },
  { inf: "zuhören", en: "to listen (to someone)", sep: true, part: "zugehört", aux: "h", level: "A2" },
  { inf: "abholen", en: "to pick up (someone)", sep: true, part: "abgeholt", aux: "h", level: "A2" },
];

export const verbsByInf = new Map(verbs.map(v => [v.inf, v]));
