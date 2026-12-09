// Endungen: how the end of a noun gives away its gender.
//
// Two kinds of clue:
//   SUFFIXES  endings like -ung, -chen, -ismus. Some are always right
//             (-ung is always die), some are strong tendencies (-e is die
//             about 9 times in 10).
//   HEADS     the last word of a compound. German glues nouns together and
//             the last one decides: das Haus → das Krankenhaus. Learn the
//             thirty or so nouns that turn up at the end of long words and
//             you know the gender of thousands of compounds.
//
// Words are written "Word|English", exceptions "g Word|English|why" where
// g is m, f or n. Every example must match its rule's ending and have its
// rule's gender; tests/validate.mjs checks that, and that words also in
// the noun list agree with it.

export const HOW = {
  always: { label: "always", rank: 0 },
  almost: { label: "almost always", rank: 1 },
  mostly: { label: "mostly", rank: 2 },
  often: { label: "more often than not", rank: 3 },
};

export const SUFFIXES = [
  // ── die ──────────────────────────────────────────────────────────
  {
    id: "ung", end: "-ung", gender: "f", how: "always", level: "A1", match: /ung$/,
    tip: "Turns a verb into a noun: wohnen → die Wohnung, meinen → die Meinung. The single most useful ending: thousands of words, no exceptions.",
    words: ["Zeitung|newspaper", "Wohnung|apartment", "Meinung|opinion", "Rechnung|bill", "Übung|exercise", "Lösung|solution", "Erfahrung|experience", "Entscheidung|decision", "Bedeutung|meaning", "Hoffnung|hope", "Einladung|invitation", "Bestellung|order", "Verspätung|delay", "Prüfung|exam", "Wohnungsbesichtigung|apartment viewing"],
    except: ["m Sprung|jump|one syllable: here -ung isn't an ending, it's part of the root", "m Schwung|momentum|one syllable again", "m Ursprung|origin|its last word is der Sprung"],
  },
  {
    id: "heit", end: "-heit", gender: "f", how: "always", level: "A1", match: /heit$/,
    tip: "Turns an adjective into an idea: frei → die Freiheit, gesund → die Gesundheit.",
    words: ["Freiheit|freedom", "Gesundheit|health", "Wahrheit|truth", "Kindheit|childhood", "Krankheit|illness", "Sicherheit|safety", "Schönheit|beauty", "Gelegenheit|opportunity", "Vergangenheit|the past", "Mehrheit|majority", "Einheit|unity; unit", "Gewohnheit|habit"],
    except: [],
  },
  {
    id: "keit", end: "-keit, -igkeit", gender: "f", how: "always", level: "A1", match: /keit$/,
    tip: "The same job as -heit, after -bar, -ig, -lich and -sam: möglich → die Möglichkeit.",
    words: ["Möglichkeit|possibility", "Fähigkeit|ability", "Schwierigkeit|difficulty", "Geschwindigkeit|speed", "Tätigkeit|activity; job", "Höflichkeit|politeness", "Sehenswürdigkeit|sight (to see)", "Einsamkeit|loneliness", "Gerechtigkeit|justice", "Flüssigkeit|liquid", "Kleinigkeit|small thing"],
    except: [],
  },
  {
    id: "schaft", end: "-schaft", gender: "f", how: "always", level: "A2", match: /schaft$/,
    tip: "A group or a state: der Freund → die Freundschaft, der Nachbar → die Nachbarschaft.",
    words: ["Freundschaft|friendship", "Mannschaft|team", "Wissenschaft|science", "Gesellschaft|society; company", "Landschaft|landscape", "Wirtschaft|economy", "Botschaft|embassy; message", "Nachbarschaft|neighborhood", "Eigenschaft|quality, trait", "Leidenschaft|passion", "Schwangerschaft|pregnancy", "Mitgliedschaft|membership"],
    except: [],
  },
  {
    id: "ion", end: "-ion (-tion, -sion)", gender: "f", how: "almost", level: "A1", match: /ion$/,
    tip: "Words shared with English: information, situation, region. If English has it in -tion, German has die …tion.",
    words: ["Information|information", "Situation|situation", "Station|station; ward", "Region|region", "Diskussion|discussion", "Version|version", "Nation|nation", "Religion|religion", "Funktion|function", "Lektion|lesson", "Aktion|campaign; special offer", "Kommunikation|communication"],
    except: ["n Stadion|stadium|from Greek -on, not -ion", "m Spion|spy|a person: male people are der", "m Skorpion|scorpion|animal from Greek -on"],
  },
  {
    id: "taet", end: "-tät", gender: "f", how: "always", level: "A2", match: /tät$/,
    tip: "English -ity: university → die Universität, quality → die Qualität.",
    words: ["Universität|university", "Qualität|quality", "Realität|reality", "Aktivität|activity", "Identität|identity", "Kreativität|creativity", "Mentalität|mentality", "Nationalität|nationality", "Pubertät|puberty", "Elektrizität|electricity", "Priorität|priority", "Spezialität|specialty"],
    except: [],
  },
  {
    id: "ei", end: "-ei, -erei", gender: "f", how: "almost", level: "A1", match: /ei$/,
    tip: "Shops, workshops and places where something is done: backen → die Bäckerei. -erei is always die.",
    words: ["Bäckerei|bakery", "Polizei|police", "Bücherei|library", "Metzgerei|butcher's", "Konditorei|cake shop", "Brauerei|brewery", "Partei|political party", "Datei|computer file", "Türkei|Turkey", "Wäscherei|laundry", "Schlägerei|brawl", "Leckerei|treat"],
    except: ["n Ei|egg|one syllable: no ending, just the word", "m Brei|porridge, mush|one syllable", "m Schrei|scream|one syllable", "m Papagei|parrot|animal, borrowed word"],
  },
  {
    id: "ie", end: "-ie", gender: "f", how: "almost", level: "A1", match: /ie$/,
    tip: "Usually said -ee (Energie, Melodie) or -ye (Familie, Linie). Fields of study: die Biologie, die Philosophie.",
    words: ["Familie|family", "Industrie|industry", "Energie|energy", "Fantasie|imagination", "Biologie|biology", "Melodie|melody", "Philosophie|philosophy", "Garantie|guarantee", "Kopie|copy", "Strategie|strategy", "Linie|line", "Batterie|battery"],
    except: ["n Knie|knee|one syllable", "n Genie|genius|a borrowed French word"],
  },
  {
    id: "ik", end: "-ik", gender: "f", how: "almost", level: "A1", match: /ik$/,
    tip: "Subjects and techniques, often English -ic or -ics: music, politics, physics.",
    words: ["Musik|music", "Politik|politics", "Fabrik|factory", "Technik|technology; technique", "Physik|physics", "Mathematik|mathematics", "Kritik|criticism", "Grafik|graphic", "Klinik|clinic", "Panik|panic", "Republik|republic", "Statistik|statistics"],
    except: ["m Atlantik|Atlantic|oceans are der", "m Pazifik|Pacific|oceans are der", "n Mosaik|mosaic|a borrowed word"],
  },
  {
    id: "ur", end: "-ur", gender: "f", how: "mostly", level: "A2", match: /ur$/,
    tip: "Latin words, often English -ure: nature, culture, temperature.",
    words: ["Natur|nature", "Kultur|culture", "Temperatur|temperature", "Reparatur|repair", "Figur|figure", "Frisur|haircut", "Tastatur|keyboard", "Struktur|structure", "Literatur|literature", "Architektur|architecture", "Agentur|agency", "Diktatur|dictatorship"],
    except: ["n Abitur|final school exam|the school-leaving exam is neuter", "m Flur|hallway|one syllable", "n Futur|future tense|grammar term"],
  },
  {
    id: "enz", end: "-enz", gender: "f", how: "always", level: "B1", match: /enz$/,
    tip: "English -ence: conference, competition (Konkurrenz), intelligence.",
    words: ["Konferenz|conference", "Konkurrenz|competition", "Existenz|existence", "Tendenz|tendency", "Intelligenz|intelligence", "Frequenz|frequency", "Lizenz|license", "Kompetenz|competence", "Differenz|difference", "Präsenz|presence"],
    except: ["m Lenz|spring (poetic)|one syllable, old word"],
  },
  {
    id: "anz", end: "-anz", gender: "f", how: "almost", level: "B1", match: /anz$/,
    tip: "English -ance: distance, tolerance, elegance.",
    words: ["Distanz|distance", "Bilanz|balance (sheet)", "Toleranz|tolerance", "Eleganz|elegance", "Instanz|authority; instance", "Arroganz|arrogance", "Allianz|alliance", "Relevanz|relevance", "Ignoranz|ignorance", "Dominanz|dominance"],
    except: ["m Tanz|dance|one syllable: -anz isn't an ending here", "m Schwanz|tail|one syllable", "m Glanz|shine|one syllable", "m Kranz|wreath|one syllable"],
  },
  {
    id: "kunft", end: "-kunft", gender: "f", how: "always", level: "A2", match: /kunft$/,
    tip: "From kommen: the coming. See the Wurzeln tab for the whole family.",
    words: ["Zukunft|future", "Ankunft|arrival", "Auskunft|information", "Herkunft|origin", "Unterkunft|accommodation", "Zusammenkunft|meeting"],
    except: [],
  },
  {
    id: "in", end: "-in (women)", gender: "f", how: "always", level: "A1", match: /in$/, kinds: ["p", "a"],
    tip: "Add -in to a male person to get the female one: der Lehrer → die Lehrerin. Only for people (and animals). Other -in words vary.",
    words: ["Lehrerin|teacher (woman)", "Ärztin|doctor (woman)", "Freundin|friend; girlfriend", "Kollegin|colleague (woman)", "Studentin|student (woman)", "Köchin|cook (woman)", "Verkäuferin|saleswoman", "Chefin|boss (woman)", "Nachbarin|neighbor (woman)", "Königin|queen", "Kundin|customer (woman)", "Löwin|lioness"],
    except: ["n Benzin|gasoline|not a person: chemical -in words are das", "n Vitamin|vitamin|not a person", "m Termin|appointment|not a person", "m Delfin|dolphin|not a person"],
  },
  {
    id: "ade", end: "-ade, -age", gender: "f", how: "almost", level: "A2", match: /(ade|age)$/,
    tip: "French endings, said as in French: die Garage (ga-RAH-zhe), die Schokolade.",
    words: ["Limonade|lemonade", "Schokolade|chocolate", "Marmelade|jam", "Parade|parade", "Fassade|facade", "Olympiade|Olympics", "Garage|garage", "Etage|floor, story", "Massage|massage", "Reportage|report, feature", "Blamage|embarrassment", "Passage|passage"],
    except: ["m Nomade|nomad|a man: male people are der"],
  },
  {
    id: "ette", end: "-ette, -elle", gender: "f", how: "almost", level: "A2", match: /(ette|elle)$/,
    tip: "More French: die Toilette, die Tablette, die Tabelle.",
    words: ["Toilette|toilet", "Tablette|pill", "Zigarette|cigarette", "Kette|chain; necklace", "Diskette|floppy disk", "Tabelle|table, chart", "Quelle|source", "Kapelle|chapel; band", "Welle|wave", "Stelle|place; job", "Zelle|cell", "Kelle|ladle"],
    except: [],
  },
  {
    id: "ose", end: "-ose, -itis", gender: "f", how: "always", level: "B2", match: /(ose|itis)$/,
    tip: "Medical words: die Diagnose, die Bronchitis. Useful at the doctor's.",
    words: ["Diagnose|diagnosis", "Prognose|forecast", "Hypnose|hypnosis", "Neurose|neurosis", "Tuberkulose|tuberculosis", "Arthrose|osteoarthritis", "Bronchitis|bronchitis", "Arthritis|arthritis", "Gastritis|gastritis"],
    except: ["m Matrose|sailor|a man: male people are der"],
  },
  {
    id: "e", end: "-e", gender: "f", how: "often", level: "A1", match: /e$/,
    tip: "About 9 in 10 nouns ending in -e are die. The exceptions are mostly male people and animals (der Junge, der Löwe), and Ge-…-e words (das Gebäude).",
    words: ["Lampe|lamp", "Straße|street", "Tasche|bag", "Katze|cat", "Sprache|language", "Woche|week", "Frage|question", "Liebe|love", "Reise|trip", "Schule|school", "Küche|kitchen", "Blume|flower", "Brücke|bridge", "Sonne|sun"],
    except: ["m Junge|boy|male people are der", "m Kollege|colleague|male people are der", "m Löwe|lion|male animals are der", "m Affe|monkey|male animal", "m Name|name|one of a small group: der Name, der Glaube, der Gedanke", "m Gedanke|thought|same small group as der Name", "m Käse|cheese|just learn it", "n Auge|eye|just learn it", "n Ende|end|just learn it", "n Interesse|interest|just learn it", "n Gebäude|building|Ge-…-e words are das", "n Gemüse|vegetables|Ge-…-e words are das"],
  },

  // ── der ──────────────────────────────────────────────────────────
  {
    id: "ling", end: "-ling", gender: "m", how: "always", level: "A2", match: /ling$/,
    tip: "Often a person described by a quality: lieb → der Liebling, lehren → der Lehrling.",
    words: ["Frühling|spring", "Schmetterling|butterfly", "Liebling|darling, favorite", "Lehrling|apprentice", "Flüchtling|refugee", "Zwilling|twin", "Feigling|coward", "Häftling|prisoner", "Säugling|infant", "Neuling|newcomer", "Fremdling|stranger", "Sperling|sparrow"],
    except: [],
  },
  {
    id: "ismus", end: "-ismus", gender: "m", how: "always", level: "B1", match: /ismus$/,
    tip: "English -ism: tourism, optimism, capitalism.",
    words: ["Tourismus|tourism", "Optimismus|optimism", "Kapitalismus|capitalism", "Journalismus|journalism", "Rassismus|racism", "Realismus|realism", "Organismus|organism", "Mechanismus|mechanism", "Egoismus|selfishness", "Pessimismus|pessimism", "Feminismus|feminism", "Terrorismus|terrorism"],
    except: [],
  },
  {
    id: "ig", end: "-ig, -ich", gender: "m", how: "almost", level: "A2", match: /(ig|ich)$/,
    tip: "Few words, but common ones: der Honig, der König, der Teppich.",
    words: ["Honig|honey", "König|king", "Essig|vinegar", "Käfig|cage", "Pfennig|penny", "Teppich|carpet", "Rettich|radish", "Kranich|crane (bird)", "Bottich|tub"],
    except: ["n Reich|empire|one syllable: no ending"],
  },
  {
    id: "or", end: "-or", gender: "m", how: "mostly", level: "A2", match: /or$/,
    tip: "Latin words for people and machines: der Motor, der Autor, der Professor.",
    words: ["Motor|engine", "Autor|author", "Professor|professor", "Direktor|director", "Doktor|doctor", "Faktor|factor", "Traktor|tractor", "Monitor|monitor", "Moderator|presenter", "Reaktor|reactor", "Humor|humor", "Sektor|sector"],
    except: ["n Tor|gate; goal|one syllable", "n Labor|lab|just learn it", "n Chlor|chlorine|chemicals are das"],
  },
  {
    id: "ist", end: "-ist", gender: "m", how: "almost", level: "A2", match: /ist$/,
    tip: "People by job or belief: der Tourist, der Polizist. The woman is die …istin.",
    words: ["Tourist|tourist", "Polizist|police officer", "Journalist|journalist", "Pianist|pianist", "Optimist|optimist", "Spezialist|specialist", "Kapitalist|capitalist", "Komponist|composer", "Realist|realist", "Gitarrist|guitarist", "Sozialist|socialist"],
    except: ["f List|cunning|one syllable", "f Frist|deadline|one syllable"],
  },
  {
    id: "ant", end: "-ant, -ent (people)", gender: "m", how: "mostly", level: "A2", match: /(ant|ent)$/,
    tip: "People and a few animals: der Student, der Patient, der Elefant. Things in -ant/-ent are often das.",
    words: ["Student|student", "Präsident|president", "Patient|patient", "Assistent|assistant", "Agent|agent", "Elefant|elephant", "Lieferant|supplier", "Praktikant|intern", "Demonstrant|protester", "Konsonant|consonant", "Diamant|diamond", "Kontinent|continent"],
    except: ["n Restaurant|restaurant|a thing, borrowed from French", "n Talent|talent|a thing, not a person", "n Element|element|-ment words are das", "n Prozent|percent|a thing"],
  },
  {
    id: "eur", end: "-eur, -ör", gender: "m", how: "always", level: "A2", match: /(eur|ör)$/,
    tip: "French job titles: der Friseur, der Ingenieur.",
    words: ["Friseur|hairdresser", "Ingenieur|engineer", "Masseur|masseur", "Regisseur|film director", "Amateur|amateur", "Konstrukteur|designer", "Likör|liqueur", "Frisör|hairdresser (other spelling)", "Chauffeur|chauffeur", "Kontrolleur|ticket inspector"],
    except: ["n Gehör|hearing|Ge- word"],
  },
  {
    id: "er", end: "-er", gender: "m", how: "often", level: "A1", match: /er$/,
    tip: "People and tools made from verbs are der: lehren → der Lehrer, wecken → der Wecker. About 6 in 10 -er nouns are der, so learn the exceptions.",
    words: ["Lehrer|teacher", "Fahrer|driver", "Bäcker|baker", "Computer|computer", "Koffer|suitcase", "Teller|plate", "Hammer|hammer", "Pullover|sweater", "Spieler|player", "Wecker|alarm clock", "Kellner|waiter", "Drucker|printer", "Fernseher|TV set", "Rechner|calculator"],
    except: ["n Fenster|window|just learn it", "n Zimmer|room|just learn it", "n Wasser|water|just learn it", "n Messer|knife|just learn it", "n Theater|theater|just learn it", "n Wetter|weather|just learn it", "n Feuer|fire|just learn it", "n Ufer|riverbank|just learn it", "f Butter|butter|just learn it", "f Mutter|mother|women are die", "f Tochter|daughter|women are die", "f Schwester|sister|women are die", "f Nummer|number|just learn it", "f Feier|party, celebration|just learn it"],
  },
  {
    id: "en", end: "-en (not from a verb)", gender: "m", how: "often", level: "A2", match: /en$/,
    tip: "Most non-verb nouns in -en are der: der Garten, der Kuchen, der Wagen. But any verb used as a noun is das (see below).",
    words: ["Garten|garden", "Kuchen|cake", "Wagen|car; cart", "Hafen|port", "Regen|rain", "Magen|stomach", "Rücken|back", "Boden|floor", "Ofen|oven", "Laden|shop", "Faden|thread", "Knochen|bone", "Schinken|ham", "Norden|north"],
    except: ["n Zeichen|sign|just learn it", "n Becken|basin; pelvis|just learn it", "n Kissen|pillow|just learn it", "n Wappen|coat of arms|just learn it", "n Examen|exam|just learn it", "n Verfahren|procedure|really a verb as noun"],
  },
  {
    id: "us", end: "-us", gender: "m", how: "mostly", level: "B1", match: /us$/,
    tip: "Latin and Greek words: der Bus, der Zirkus, der Rhythmus.",
    words: ["Bus|bus", "Zirkus|circus", "Rhythmus|rhythm", "Kaktus|cactus", "Globus|globe", "Status|status", "Bonus|bonus", "Modus|mode", "Zyklus|cycle", "Typus|type", "Kasus|grammatical case", "Campus|campus"],
    except: ["n Virus|virus|neuter in standard German (der in everyday talk)", "n Haus|house|one syllable: no ending", "f Maus|mouse|one syllable: no ending"],
  },

  // ── das ──────────────────────────────────────────────────────────
  {
    id: "chen", end: "-chen, -lein", gender: "n", how: "always", level: "A1", match: /(chen|lein)$/,
    tip: "Little things, and always das, whatever the word was before: die Maus → das Mäuschen, die Magd → das Mädchen.",
    words: ["Mädchen|girl", "Brötchen|bread roll", "Hähnchen|chicken (to eat)", "Märchen|fairy tale", "Kaninchen|rabbit", "Würstchen|little sausage", "Plätzchen|cookie", "Eichhörnchen|squirrel", "Häuschen|little house", "Päckchen|small parcel", "Fräulein|Miss (old)", "Büchlein|little book", "Männlein|little man", "Tischlein|little table"],
    except: [],
  },
  {
    id: "ment", end: "-ment", gender: "n", how: "almost", level: "A2", match: /ment$/,
    tip: "Latin words, said with stress on the end: das Dokument, das Medikament.",
    words: ["Dokument|document", "Medikament|medicine", "Instrument|instrument", "Parlament|parliament", "Experiment|experiment", "Argument|argument", "Apartment|apartment", "Kompliment|compliment", "Element|element", "Fundament|foundation", "Testament|will", "Management|management"],
    except: ["m Moment|moment (of time)|just learn it: der Moment", "m Zement|cement|just learn it"],
  },
  {
    id: "um", end: "-um (Latin)", gender: "n", how: "almost", level: "A2", match: /um$/,
    tip: "Latin words: das Museum, das Zentrum, das Studium.",
    words: ["Museum|museum", "Zentrum|center", "Datum|date", "Studium|university studies", "Gymnasium|academic high school", "Publikum|audience", "Stadium|stage, phase", "Album|album", "Aquarium|aquarium", "Medium|medium", "Visum|visa", "Ministerium|ministry"],
    except: ["m Raum|room, space|one syllable: no ending", "m Baum|tree|one syllable", "m Konsum|consumption|just learn it", "m Irrtum|mistake|-tum, see below"],
  },
  {
    id: "tum", end: "-tum", gender: "n", how: "mostly", level: "B1", match: /tum$/,
    tip: "A state or the things that come with it: eigen → das Eigentum.",
    words: ["Eigentum|property", "Wachstum|growth", "Christentum|Christianity", "Altertum|antiquity", "Brauchtum|customs, traditions", "Königtum|kingship", "Heiligtum|shrine", "Bistum|diocese"],
    except: ["m Irrtum|mistake|one of two der exceptions", "m Reichtum|wealth|the other der exception"],
  },
  {
    id: "nis", end: "-nis", gender: "n", how: "mostly", level: "B1", match: /nis$/,
    tip: "About 7 in 10 are das: das Ergebnis, das Zeugnis. The die ones are mostly states of mind or the world: die Erlaubnis, die Kenntnis.",
    words: ["Ergebnis|result", "Zeugnis|report card; reference", "Erlebnis|experience", "Gefängnis|prison", "Geheimnis|secret", "Verständnis|understanding", "Hindernis|obstacle", "Bedürfnis|need", "Ereignis|event", "Gedächtnis|memory", "Verhältnis|relationship; ratio", "Bekenntnis|confession"],
    except: ["f Erlaubnis|permission|one of the die group", "f Kenntnis|knowledge|one of the die group", "f Erkenntnis|realization|one of the die group", "f Wildnis|wilderness|one of the die group", "f Finsternis|darkness|one of the die group", "f Besorgnis|concern|one of the die group"],
  },
  {
    id: "o", end: "-o", gender: "n", how: "mostly", level: "A1", match: /o$/,
    tip: "Short and borrowed words: das Auto, das Kino, das Büro.",
    words: ["Auto|car", "Kino|cinema", "Büro|office", "Konto|bank account", "Foto|photo", "Radio|radio", "Video|video", "Echo|echo", "Risiko|risk", "Casino|casino", "Piano|piano", "Logo|logo"],
    except: ["m Euro|euro|currencies are der", "m Zoo|zoo|just learn it", "m Espresso|espresso|coffees are der (der Kaffee)", "f Avocado|avocado|just learn it", "f Disco|disco|short for die Diskothek"],
  },
  {
    id: "ma", end: "-ma", gender: "n", how: "mostly", level: "B1", match: /ma$/,
    tip: "Greek words: das Thema, das Klima, das Drama.",
    words: ["Thema|topic", "Klima|climate", "Drama|drama", "Schema|pattern", "Komma|comma", "Dogma|dogma", "Asthma|asthma", "Trauma|trauma", "Aroma|aroma", "Dilemma|dilemma", "Koma|coma", "Paradigma|paradigm"],
    except: ["f Firma|company|just learn it", "f Oma|grandma|women are die", "f Mama|mom|women are die"],
  },
  {
    id: "ett", end: "-ett", gender: "n", how: "almost", level: "B1", match: /ett$/,
    tip: "French and Italian words: das Ballett, das Tablett.",
    words: ["Ballett|ballet", "Kabinett|cabinet", "Etikett|label", "Quartett|quartet", "Duett|duet", "Parkett|parquet floor", "Skelett|skeleton", "Tablett|tray", "Bankett|banquet", "Kabarett|cabaret"],
    except: [],
  },
  {
    id: "il", end: "-il", gender: "n", how: "mostly", level: "B1", match: /il$/,
    tip: "Latin and French words: das Ventil, das Profil.",
    words: ["Ventil|valve", "Profil|profile", "Krokodil|crocodile", "Exil|exile", "Fossil|fossil", "Textil|textile", "Detail|detail", "Reptil|reptile"],
    except: ["m Stil|style|just learn it", "m April|April|months are der"],
  },
  {
    id: "inf", end: "verbs as nouns (-en)", gender: "n", how: "always", level: "A1", match: /(en|ern|eln)$/,
    tip: "Any verb can be a noun: capital letter, and das. Das Essen, das Leben, das Schwimmen.",
    words: ["Essen|food; eating", "Leben|life", "Schwimmen|swimming", "Lesen|reading", "Rauchen|smoking", "Treffen|meeting", "Vertrauen|trust", "Wissen|knowledge", "Verhalten|behavior", "Einkaufen|shopping", "Abendessen|dinner", "Wandern|hiking"],
    except: [],
  },
  {
    id: "ge", end: "Ge- …", gender: "n", how: "mostly", level: "A2", match: /^Ge/,
    tip: "Collections and results, often with -e at the end: das Gebirge (the mountains), das Gebäude. The start, not the end, is the clue here.",
    words: ["Gebäude|building", "Gemüse|vegetables", "Gebirge|mountain range", "Getränk|drink", "Gesicht|face", "Geschenk|present", "Gespräch|conversation", "Gefühl|feeling", "Gesetz|law", "Gewitter|thunderstorm", "Geld|money", "Gepäck|luggage"],
    except: ["m Geburtstag|birthday|its last word is der Tag", "f Geschichte|story; history|just learn it", "m Geschmack|taste|just learn it", "m Gedanke|thought|just learn it", "f Gefahr|danger|just learn it", "m Gewinn|profit; prize|just learn it", "f Geduld|patience|just learn it"],
  },
];

// The last word of a compound decides its gender. The joining letters
// (-s-, -n-, -es-) don't change that: Arbeit + s + Platz = der Arbeitsplatz.
export const HEADS = [
  { head: "Haus", gender: "n", en: "house", words: ["Krankenhaus|hospital", "Rathaus|town hall", "Kaufhaus|department store", "Gasthaus|inn", "Treppenhaus|stairwell", "Hochhaus|high-rise"] },
  { head: "Platz", gender: "m", en: "place, square, seat", words: ["Parkplatz|parking spot", "Arbeitsplatz|workplace", "Marktplatz|market square", "Spielplatz|playground", "Sitzplatz|seat", "Campingplatz|campsite"] },
  { head: "Zeit", gender: "f", en: "time", words: ["Freizeit|free time", "Arbeitszeit|working hours", "Mittagszeit|lunchtime", "Jahreszeit|season", "Hochzeit|wedding", "Öffnungszeit|opening hours"] },
  { head: "Tag", gender: "m", en: "day", words: ["Geburtstag|birthday", "Feiertag|public holiday", "Alltag|everyday life", "Nachmittag|afternoon", "Montag|Monday", "Wochentag|weekday"] },
  { head: "Stadt", gender: "f", en: "city", words: ["Hauptstadt|capital", "Altstadt|old town", "Innenstadt|city center", "Großstadt|big city", "Heimatstadt|hometown", "Kleinstadt|small town"] },
  { head: "Zimmer", gender: "n", en: "room", words: ["Wohnzimmer|living room", "Schlafzimmer|bedroom", "Badezimmer|bathroom", "Kinderzimmer|kids' room", "Einzelzimmer|single room", "Arbeitszimmer|study"] },
  { head: "Karte", gender: "f", en: "card, ticket, map", words: ["Fahrkarte|ticket", "Speisekarte|menu", "Postkarte|postcard", "Kreditkarte|credit card", "Landkarte|map", "Eintrittskarte|admission ticket"] },
  { head: "Hof", gender: "m", en: "yard, court", words: ["Bahnhof|train station", "Friedhof|cemetery", "Bauernhof|farm", "Innenhof|courtyard", "Schulhof|schoolyard", "Hauptbahnhof|main station"] },
  { head: "Hafen", gender: "m", en: "port", words: ["Flughafen|airport", "Seehafen|seaport", "Yachthafen|marina"] },
  { head: "Bahn", gender: "f", en: "track, railway", words: ["Autobahn|motorway", "Straßenbahn|tram", "Eisenbahn|railway", "Achterbahn|roller coaster", "Laufbahn|career", "Seilbahn|cable car"] },
  { head: "Zeug", gender: "n", en: "stuff, gear", words: ["Flugzeug|airplane", "Werkzeug|tool", "Spielzeug|toy", "Fahrzeug|vehicle", "Feuerzeug|lighter", "Schlagzeug|drum kit"] },
  { head: "Schrank", gender: "m", en: "cupboard", words: ["Kühlschrank|fridge", "Kleiderschrank|wardrobe", "Küchenschrank|kitchen cabinet", "Medizinschrank|medicine cabinet"] },
  { head: "Tür", gender: "f", en: "door", words: ["Haustür|front door", "Autotür|car door", "Hintertür|back door", "Schiebetür|sliding door"] },
  { head: "Weg", gender: "m", en: "way, path", words: ["Radweg|bike lane", "Heimweg|way home", "Ausweg|way out", "Rückweg|way back", "Fußweg|footpath", "Umweg|detour"] },
  { head: "Straße", gender: "f", en: "street", words: ["Hauptstraße|main street", "Landstraße|country road", "Einbahnstraße|one-way street", "Seitenstraße|side street"] },
  { head: "Mittel", gender: "n", en: "means, agent", words: ["Lebensmittel|groceries", "Verkehrsmittel|means of transport", "Waschmittel|detergent", "Hilfsmittel|aid", "Heilmittel|remedy", "Schmerzmittel|painkiller"] },
  { head: "Geld", gender: "n", en: "money", words: ["Taschengeld|pocket money", "Trinkgeld|tip", "Bargeld|cash", "Kleingeld|change", "Kindergeld|child benefit", "Wechselgeld|change (given back)"] },
  { head: "Raum", gender: "m", en: "room, space", words: ["Warteraum|waiting room", "Zeitraum|period", "Weltraum|outer space", "Kofferraum|car trunk", "Lebensraum|habitat", "Abstellraum|storeroom"] },
  { head: "Spiel", gender: "n", en: "game", words: ["Fußballspiel|soccer match", "Kartenspiel|card game", "Beispiel|example", "Videospiel|video game", "Schauspiel|play", "Brettspiel|board game"] },
  { head: "Buch", gender: "n", en: "book", words: ["Wörterbuch|dictionary", "Kochbuch|cookbook", "Tagebuch|diary", "Kinderbuch|children's book", "Lehrbuch|textbook", "Hörbuch|audiobook"] },
  { head: "Werk", gender: "n", en: "work, plant", words: ["Kunstwerk|work of art", "Kraftwerk|power plant", "Feuerwerk|fireworks", "Handwerk|trade, craft", "Bauwerk|structure", "Netzwerk|network"] },
  { head: "Stelle", gender: "f", en: "place, spot, job", words: ["Haltestelle|stop (bus, tram)", "Tankstelle|gas station", "Baustelle|construction site", "Arbeitsstelle|job", "Unfallstelle|accident site", "Beratungsstelle|advice center"] },
  { head: "Land", gender: "n", en: "country, land", words: ["Ausland|abroad", "Heimatland|home country", "Bundesland|federal state", "Festland|mainland", "Ackerland|farmland"] },
  { head: "Mann", gender: "m", en: "man", words: ["Ehemann|husband", "Geschäftsmann|businessman", "Feuerwehrmann|firefighter", "Schneemann|snowman", "Kaufmann|merchant"] },
  { head: "Frau", gender: "f", en: "woman", words: ["Ehefrau|wife", "Geschäftsfrau|businesswoman", "Hausfrau|housewife", "Kauffrau|merchant (woman)"] },
  { head: "Stück", gender: "n", en: "piece", words: ["Frühstück|breakfast", "Grundstück|plot of land", "Kleidungsstück|item of clothing", "Musikstück|piece of music", "Theaterstück|play", "Kuchenstück|piece of cake"] },
  { head: "Schule", gender: "f", en: "school", words: ["Grundschule|primary school", "Hochschule|university", "Fahrschule|driving school", "Sprachschule|language school", "Berufsschule|vocational school"] },
  { head: "Markt", gender: "m", en: "market", words: ["Supermarkt|supermarket", "Weihnachtsmarkt|Christmas market", "Flohmarkt|flea market", "Arbeitsmarkt|job market", "Wochenmarkt|weekly market"] },
  { head: "Amt", gender: "n", en: "office (public)", words: ["Bürgeramt|citizens' office", "Finanzamt|tax office", "Standesamt|registry office", "Ordnungsamt|public order office", "Jugendamt|youth welfare office"] },
  { head: "Wort", gender: "n", en: "word", words: ["Passwort|password", "Fremdwort|foreign word", "Sprichwort|proverb", "Schimpfwort|swear word", "Stichwort|keyword", "Lieblingswort|favorite word"] },
  { head: "Sache", gender: "f", en: "thing, matter", words: ["Hauptsache|main thing", "Ursache|cause", "Tatsache|fact", "Nebensache|side issue", "Privatsache|private matter"] },
  { head: "Schuh", gender: "m", en: "shoe", words: ["Handschuh|glove", "Turnschuh|sneaker", "Hausschuh|slipper", "Wanderschuh|hiking boot"] },
  { head: "Zug", gender: "m", en: "train; pull", words: ["Anzug|suit", "Umzug|move (house)", "Aufzug|elevator", "Schnellzug|express train", "Nachtzug|night train", "Bezug|reference; cover"] },
  { head: "Licht", gender: "n", en: "light", words: ["Sonnenlicht|sunlight", "Blaulicht|flashing blue light", "Rücklicht|tail light", "Kerzenlicht|candlelight", "Tageslicht|daylight"] },
  { head: "Nummer", gender: "f", en: "number", words: ["Telefonnummer|phone number", "Hausnummer|house number", "Handynummer|cell number", "Kundennummer|customer number"] },
  { head: "Arbeit", gender: "f", en: "work", words: ["Hausarbeit|housework; term paper", "Gartenarbeit|gardening", "Zusammenarbeit|cooperation", "Teilzeitarbeit|part-time work", "Doktorarbeit|PhD thesis"] },
  { head: "Gespräch", gender: "n", en: "conversation", words: ["Telefongespräch|phone call", "Vorstellungsgespräch|job interview", "Kundengespräch|client meeting", "Selbstgespräch|talking to yourself"] },
  { head: "Fest", gender: "n", en: "festival, party", words: ["Oktoberfest|Oktoberfest", "Sommerfest|summer party", "Familienfest|family celebration", "Volksfest|funfair", "Weihnachtsfest|Christmas"] },
  { head: "Brot", gender: "n", en: "bread", words: ["Butterbrot|sandwich (buttered bread)", "Abendbrot|supper", "Vollkornbrot|wholegrain bread", "Weißbrot|white bread"] },
  { head: "Saft", gender: "m", en: "juice", words: ["Orangensaft|orange juice", "Apfelsaft|apple juice", "Traubensaft|grape juice"] },
  { head: "Teil", gender: "m", en: "part", words: ["Stadtteil|part of town", "Vorteil|advantage", "Nachteil|disadvantage", "Großteil|majority"], except: ["n Gegenteil|opposite|das Teil exists too: the opposite, a spare part (das Ersatzteil) and an item are das", "n Ersatzteil|spare part|a physical piece: das Teil"] },
  { head: "Mut", gender: "m", en: "courage, mood", words: ["Übermut|high spirits", "Hochmut|arrogance", "Unmut|displeasure"], except: ["f Armut|poverty|not from Mut at all: an old -ut ending", "f Demut|humility|old exception", "f Wehmut|melancholy|old exception", "f Anmut|grace|old exception"] },
  { head: "See", gender: "m", en: "lake", words: ["Bodensee|Lake Constance", "Stausee|reservoir", "Bergsee|mountain lake", "Badesee|swimming lake"], except: ["f Ostsee|Baltic Sea|die See means the sea", "f Nordsee|North Sea|die See means the sea", "f Tiefsee|deep sea|die See means the sea"] },
];

export const COMPOUND_TIPS = [
  "Read long words from the right. The last piece names the thing, the rest describes it: Kühl·schrank is a cool cupboard.",
  "The joining letters -s-, -n-, -es-, -er- don't count: Arbeit·s·platz, Kranke·n·haus, Kind·er·garten.",
  "Learn the 40 words below with their article and you know the gender of thousands of words you've never seen.",
  "A handful of word pairs change meaning with gender: der See (lake) and die See (sea), der Teil (share) and das Teil (a piece, part).",
];

// ── parsed lists ───────────────────────────────────────────────────
const parseWord = (s, gender) => {
  const [de, en] = s.split("|");
  return { de, en, gender };
};
const parseExcept = s => {
  const [g, rest] = [s[0], s.slice(2)];
  const [de, en, why] = rest.split("|");
  return { de, en, gender: g, why };
};

export const suffixes = SUFFIXES.map(r => ({
  ...r,
  words: r.words.filter(Boolean).map(w => parseWord(w, r.gender)),
  except: r.except.map(parseExcept),
}));
export const suffixById = new Map(suffixes.map(r => [r.id, r]));

export const heads = HEADS.map(h => ({
  ...h,
  id: h.head.toLowerCase().replace(/[äöüß]/g, c => ({ ä: "ae", ö: "oe", ü: "ue", ß: "ss" })[c]),
  words: h.words.filter(Boolean).map(w => parseWord(w, h.gender)),
  except: (h.except ?? []).map(parseExcept),
}));
export const headById = new Map(heads.map(h => [h.id, h]));

/** Where the head starts inside a compound: Kranken|haus. */
export function splitCompound(word, head) {
  const i = word.toLowerCase().lastIndexOf(head.toLowerCase());
  if (i <= 0) return [word, ""];
  return [word.slice(0, i), word.slice(i)];
}

export const ARTICLE = { m: "der", f: "die", n: "das" };
