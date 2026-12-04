// Short reading texts, A1 to C1, written for DeutschFuchs. Tap any word in
// the app to see what it means; nouns from the word list also show their
// gender. gloss covers the words the list doesn't (keys are lower case).
// questions: [question, choices, index of the answer, why]

export const TEXTS = [
  {
    id: "r-a1-lena",
    level: "A1",
    title: "Das ist Lena",
    topic: "Introductions",
    text: [
      "Hallo! Ich heiße Lena und ich bin 24 Jahre alt. Ich komme aus Österreich, aber ich wohne jetzt in München.",
      "Ich bin Studentin. Ich studiere Medizin. Am Morgen trinke ich immer einen Kaffee und esse ein Brötchen.",
      "Am Wochenende spiele ich Tennis mit meiner Freundin Sara. Sara kommt aus Spanien. Sie spricht Spanisch, Englisch und ein bisschen Deutsch.",
    ],
    gloss: { heiße: "am called", alt: "old", aber: "but", jetzt: "now", studiere: "study", immer: "always", trinke: "drink", esse: "eat", spiele: "play", spricht: "speaks", "ein bisschen": "a little", bisschen: "a little", wohne: "live", komme: "come" },
    questions: [
      ["Wo wohnt Lena?", ["In Österreich", "In München", "In Spanien"], 1, "Ich wohne jetzt in München. She comes from Austria."],
      ["Was isst Lena am Morgen?", ["Ein Brötchen", "Einen Apfel", "Nichts"], 0, "Ich esse ein Brötchen."],
      ["Wer ist Sara?", ["Lenas Schwester", "Lenas Freundin", "Lenas Lehrerin"], 1, "mit meiner Freundin Sara"],
    ],
  },
  {
    id: "r-a1-einkaufen",
    level: "A1",
    title: "Im Supermarkt",
    topic: "Shopping",
    text: [
      "Es ist Samstag. Tom geht in den Supermarkt. Er braucht Milch, Eier, Tomaten und Brot.",
      "Die Milch kostet einen Euro. Die Tomaten sind heute im Angebot. Tom nimmt ein Kilo. Brot gibt es nicht mehr, also kauft er Brötchen.",
      "An der Kasse sagt die Kassiererin: „Das macht zwölf Euro fünfzig.“ Tom bezahlt mit Karte. „Schönes Wochenende!“, sagt sie.",
    ],
    gloss: { braucht: "needs", kostet: "costs", "im angebot": "on sale", angebot: "special offer", nimmt: "takes", "gibt es": "there is", "nicht mehr": "no more", also: "so", kauft: "buys", kasse: "checkout", kassiererin: "cashier (f)", "das macht": "that comes to", bezahlt: "pays", "mit karte": "by card", schönes: "nice" },
    questions: [
      ["Was ist heute im Angebot?", ["Die Milch", "Die Tomaten", "Das Brot"], 1, "Die Tomaten sind heute im Angebot."],
      ["Warum kauft Tom Brötchen?", ["Er mag kein Brot.", "Es gibt kein Brot mehr.", "Brötchen sind billiger."], 1, "Brot gibt es nicht mehr, also kauft er Brötchen."],
      ["Wie bezahlt Tom?", ["Bar", "Mit Karte", "Gar nicht"], 1, "Tom bezahlt mit Karte."],
    ],
  },
  {
    id: "r-a2-umzug",
    level: "A2",
    title: "Der Umzug",
    topic: "Home",
    text: [
      "Letzten Monat bin ich nach Leipzig gezogen. Meine neue Wohnung ist klein, aber hell, und sie hat einen Balkon. Die alte Wohnung war größer, aber sehr dunkel.",
      "Der Umzug war anstrengend. Meine Freunde haben mir geholfen, die Kisten in den dritten Stock zu tragen. Leider gibt es keinen Aufzug! Danach haben wir zusammen Pizza gegessen.",
      "Jetzt fehlt nur noch ein Sofa. Am Samstag will ich in ein Möbelhaus fahren. Ich hoffe, dass ich etwas Günstiges finde.",
    ],
    gloss: { "letzten monat": "last month", gezogen: "moved", hell: "bright", dunkel: "dark", umzug: "move (house)", anstrengend: "exhausting", geholfen: "helped", kisten: "boxes", stock: "floor", tragen: "carry", leider: "unfortunately", aufzug: "lift, elevator", danach: "afterwards", zusammen: "together", fehlt: "is missing", "nur noch": "only… left", möbelhaus: "furniture store", hoffe: "hope", günstiges: "cheap, good value" },
    questions: [
      ["Wie ist die neue Wohnung?", ["Groß und dunkel", "Klein und hell", "Klein und dunkel"], 1, "klein, aber hell"],
      ["Warum war der Umzug anstrengend?", ["Es gibt keinen Aufzug.", "Es hat geregnet.", "Die Freunde hatten keine Zeit."], 0, "Kisten in den dritten Stock … Leider gibt es keinen Aufzug!"],
      ["Was braucht die Person noch?", ["Einen Balkon", "Ein Sofa", "Kisten"], 1, "Jetzt fehlt nur noch ein Sofa."],
    ],
  },
  {
    id: "r-a2-arzt",
    level: "A2",
    title: "Beim Arzt",
    topic: "Health",
    text: [
      "Seit drei Tagen habe ich Halsschmerzen und Fieber. Heute Morgen habe ich bei meiner Ärztin angerufen und einen Termin bekommen.",
      "Im Wartezimmer saßen schon viele Leute. Nach einer Stunde hat die Ärztin mich untersucht. „Sie haben eine Erkältung“, hat sie gesagt. „Sie müssen viel Tee trinken und im Bett bleiben.“",
      "Sie hat mir ein Rezept für Tabletten gegeben und mich für drei Tage krankgeschrieben. Jetzt liege ich auf dem Sofa und schaue Serien.",
    ],
    gloss: { seit: "for, since", halsschmerzen: "sore throat", fieber: "fever", termin: "appointment", bekommen: "got", wartezimmer: "waiting room", saßen: "sat", leute: "people", untersucht: "examined", erkältung: "cold", rezept: "prescription", tabletten: "pills", krankgeschrieben: "signed off sick", liege: "am lying", schaue: "watch", serien: "TV series" },
    questions: [
      ["Was hat die Person?", ["Eine Erkältung", "Ein gebrochenes Bein", "Kopfschmerzen"], 0, "Sie haben eine Erkältung."],
      ["Wie lange hat die Person gewartet?", ["Zehn Minuten", "Eine Stunde", "Drei Tage"], 1, "Nach einer Stunde hat die Ärztin mich untersucht."],
      ["Was soll die Person machen?", ["Sport machen", "Arbeiten gehen", "Tee trinken und im Bett bleiben"], 2, "Sie müssen viel Tee trinken und im Bett bleiben."],
    ],
  },
  {
    id: "r-b1-bewerbung",
    level: "B1",
    title: "Eine E-Mail an die Chefin",
    topic: "Work",
    text: [
      "Sehr geehrte Frau Becker, vielen Dank für das freundliche Gespräch am Dienstag. Ich habe mich sehr gefreut, Ihr Team kennenzulernen.",
      "Wie besprochen schicke ich Ihnen im Anhang meine Zeugnisse. Leider kann ich erst am 1. Oktober anfangen, weil ich bei meiner jetzigen Firma eine Kündigungsfrist von drei Monaten habe.",
      "Falls Sie noch Fragen haben, können Sie mich gern jederzeit anrufen. Ich würde mich freuen, bald von Ihnen zu hören. Mit freundlichen Grüßen, Jonas Weber",
    ],
    gloss: { "sehr geehrte": "dear (formal)", gespräch: "conversation, interview", kennenzulernen: "to get to know", "wie besprochen": "as discussed", schicke: "send", anhang: "attachment", zeugnisse: "references, certificates", erst: "not until", anfangen: "start", jetzigen: "current", kündigungsfrist: "notice period", falls: "in case, if", jederzeit: "any time", "mit freundlichen grüßen": "kind regards" },
    questions: [
      ["Warum schreibt Jonas?", ["Er möchte kündigen.", "Er bedankt sich und schickt Unterlagen.", "Er sagt das Gespräch ab."], 1, "vielen Dank für das Gespräch … schicke ich Ihnen im Anhang meine Zeugnisse"],
      ["Warum kann er erst im Oktober anfangen?", ["Er macht Urlaub.", "Er hat eine Kündigungsfrist.", "Er ist krank."], 1, "eine Kündigungsfrist von drei Monaten"],
      ["Welche Form ist hier höflich?", ["Hey Frau Becker", "Sehr geehrte Frau Becker", "Liebe Chefin"], 1, "Sehr geehrte … and Mit freundlichen Grüßen are the formal pair."],
    ],
  },
  {
    id: "r-b1-fahrrad",
    level: "B1",
    title: "Mit dem Rad durch die Stadt",
    topic: "City life",
    text: [
      "Immer mehr Menschen in deutschen Städten fahren mit dem Fahrrad zur Arbeit. In Münster gibt es sogar mehr Fahrräder als Einwohner.",
      "Viele sagen, dass sie mit dem Rad schneller sind als mit dem Auto, weil sie nicht im Stau stehen und keinen Parkplatz suchen müssen. Außerdem ist es gut für die Gesundheit und billiger als ein Monatsticket.",
      "Kritiker meinen aber, dass es noch zu wenige sichere Radwege gibt. Besonders im Winter, wenn es früh dunkel wird, fühlen sich viele Radfahrer auf den Straßen nicht sicher.",
    ],
    gloss: { "immer mehr": "more and more", sogar: "even", einwohner: "inhabitants", stau: "traffic jam", parkplatz: "parking space", außerdem: "besides", gesundheit: "health", billiger: "cheaper", monatsticket: "monthly pass", kritiker: "critics", meinen: "think, say", sichere: "safe", radwege: "cycle lanes", besonders: "especially", "fühlen sich": "feel" },
    questions: [
      ["Was ist besonders an Münster?", ["Es gibt keine Autos.", "Es gibt mehr Fahrräder als Einwohner.", "Fahrräder sind verboten."], 1, "mehr Fahrräder als Einwohner"],
      ["Welcher Vorteil wird NICHT genannt?", ["Kein Stau", "Gesundheit", "Man bleibt trocken"], 2, "Traffic, parking, health and price are named. Staying dry isn't."],
      ["Was kritisieren manche?", ["Zu wenige sichere Radwege", "Zu teure Fahrräder", "Zu viele Radwege"], 0, "es noch zu wenige sichere Radwege gibt"],
    ],
  },
  {
    id: "r-b2-homeoffice",
    level: "B2",
    title: "Homeoffice: Fluch oder Segen?",
    topic: "Work",
    text: [
      "Seit der Pandemie arbeiten Millionen Deutsche zumindest teilweise von zu Hause aus. Was als Notlösung begann, ist für viele Unternehmen zum Normalfall geworden.",
      "Befürworter betonen, dass der Arbeitsweg wegfällt und man Beruf und Familie besser vereinbaren kann. Studien deuten zudem darauf hin, dass viele Beschäftigte zu Hause konzentrierter arbeiten, sofern sie einen ruhigen Arbeitsplatz haben.",
      "Andererseits klagen manche über Einsamkeit und darüber, dass die Grenze zwischen Arbeit und Freizeit verschwimmt. Wer abends noch schnell E-Mails beantwortet, kommt nie richtig zur Ruhe. Viele Firmen setzen deshalb auf ein hybrides Modell: zwei bis drei Tage im Büro, den Rest zu Hause.",
    ],
    gloss: { "fluch oder segen": "curse or blessing", zumindest: "at least", teilweise: "partly", notlösung: "stopgap", unternehmen: "companies", normalfall: "norm", befürworter: "supporters", betonen: "stress", arbeitsweg: "commute", wegfällt: "disappears", vereinbaren: "reconcile, combine", "deuten darauf hin": "indicate", zudem: "moreover", beschäftigte: "employees", sofern: "provided that", andererseits: "on the other hand", klagen: "complain", einsamkeit: "loneliness", grenze: "boundary", verschwimmt: "blurs", "zur ruhe kommen": "switch off, unwind", "setzen auf": "rely on, opt for" },
    questions: [
      ["Was war Homeoffice am Anfang?", ["Eine Notlösung", "Ein Privileg für Chefs", "Verboten"], 0, "Was als Notlösung begann …"],
      ["Wann arbeiten viele zu Hause konzentrierter?", ["Immer", "Wenn sie einen ruhigen Arbeitsplatz haben", "Nur abends"], 1, "sofern = provided that: sofern sie einen ruhigen Arbeitsplatz haben"],
      ["Welche Lösung wählen viele Firmen?", ["Nur Büro", "Nur Homeoffice", "Ein hybrides Modell"], 2, "zwei bis drei Tage im Büro, den Rest zu Hause"],
    ],
  },
  {
    id: "r-b2-sprache",
    level: "B2",
    title: "Warum Erwachsene anders lernen",
    topic: "Learning",
    text: [
      "Kinder lernen Sprachen scheinbar mühelos, während Erwachsene oft verzweifeln. Doch Forscher betonen, dass Erwachsene durchaus Vorteile haben: Sie können Regeln bewusst verstehen und Strategien gezielt einsetzen.",
      "Entscheidend sei vor allem, wie regelmäßig man übt. Wer täglich zwanzig Minuten spricht, liest und hört, macht in der Regel schnellere Fortschritte als jemand, der einmal pro Woche drei Stunden paukt.",
      "Außerdem lohnt es sich, Fehler nicht als Niederlage zu betrachten. Je öfter man sich traut zu sprechen, desto schneller verschwindet die Angst, und desto natürlicher klingt man.",
    ],
    gloss: { scheinbar: "seemingly", mühelos: "effortlessly", verzweifeln: "despair", forscher: "researchers", durchaus: "definitely", bewusst: "consciously", gezielt: "deliberately", einsetzen: "use", entscheidend: "decisive", "sei": "is (reported)", regelmäßig: "regularly", "in der regel": "as a rule", fortschritte: "progress", paukt: "crams", "lohnt es sich": "it's worth it", niederlage: "defeat", betrachten: "regard", "sich trauen": "dare", traut: "dares", verschwindet: "disappears", klingt: "sounds" },
    questions: [
      ["Welchen Vorteil haben Erwachsene?", ["Sie haben keinen Akzent.", "Sie können Regeln bewusst verstehen.", "Sie brauchen nicht zu üben."], 1, "Sie können Regeln bewusst verstehen"],
      ["Was bringt laut Text am meisten?", ["Einmal pro Woche lange lernen", "Täglich kurz üben", "Nur Grammatik lernen"], 1, "täglich zwanzig Minuten … schnellere Fortschritte"],
      ["Was bedeutet „Je öfter …, desto schneller …“?", ["The more often…, the faster…", "Although often…, still fast…", "As soon as…, then…"], 0, "je … desto = the … the …"],
    ],
  },
  {
    id: "r-c1-stadt",
    level: "C1",
    title: "Die Rückkehr der Innenstädte",
    topic: "Society",
    text: [
      "Leerstehende Ladenlokale, verwaiste Fußgängerzonen: Das Bild vieler deutscher Innenstädte hat sich in den vergangenen Jahren merklich gewandelt. Der zunehmende Onlinehandel, so die gängige Diagnose, habe den klassischen Einzelhandel in die Knie gezwungen.",
      "Stadtplaner plädieren inzwischen dafür, die Innenstadt nicht länger ausschließlich als Einkaufsort zu begreifen. Vielmehr solle sie wieder ein Ort des Wohnens, der Begegnung und der Kultur werden. Erste Kommunen haben leerstehende Kaufhäuser bereits in Bibliotheken, Werkstätten und Wohnungen umgewandelt.",
      "Ob dieser Wandel gelingt, hängt nicht zuletzt davon ab, ob Eigentümer bereit sind, ihre Mietvorstellungen den veränderten Verhältnissen anzupassen. Ungeachtet aller Schwierigkeiten zeichnet sich ab, dass die Innenstadt der Zukunft vielfältiger sein dürfte als die der Vergangenheit.",
    ],
    gloss: { leerstehende: "vacant", ladenlokale: "shop premises", verwaiste: "deserted", "fußgängerzonen": "pedestrian zones", merklich: "noticeably", gewandelt: "changed", zunehmende: "growing", onlinehandel: "online retail", gängige: "common", "in die knie gezwungen": "brought to its knees", einzelhandel: "retail", plädieren: "argue, make the case", inzwischen: "meanwhile, by now", ausschließlich: "exclusively", begreifen: "understand, see", vielmehr: "rather", begegnung: "encounter, meeting people", kommunen: "municipalities", umgewandelt: "converted", gelingt: "succeeds", "nicht zuletzt": "not least", eigentümer: "owners", mietvorstellungen: "rent expectations", verhältnissen: "circumstances", anzupassen: "to adapt", ungeachtet: "regardless of", "zeichnet sich ab": "is becoming apparent", vielfältiger: "more diverse", dürfte: "is likely to" },
    questions: [
      ["Wem gibt die gängige Diagnose die Schuld?", ["Den Stadtplanern", "Dem Onlinehandel", "Den Bibliotheken"], 1, "Der zunehmende Onlinehandel … habe den Einzelhandel in die Knie gezwungen. habe is Konjunktiv I: the text is reporting the diagnosis."],
      ["Was schlagen Stadtplaner vor?", ["Mehr Parkplätze", "Die Innenstadt auch zum Wohnen und für Kultur nutzen", "Kaufhäuser abreißen"], 1, "ein Ort des Wohnens, der Begegnung und der Kultur"],
      ["Wovon hängt der Erfolg unter anderem ab?", ["Vom Wetter", "Von den Mieten, die Eigentümer verlangen", "Von neuen Autobahnen"], 1, "ob Eigentümer bereit sind, ihre Mietvorstellungen … anzupassen"],
    ],
  },
  {
    id: "r-c1-ki",
    level: "C1",
    title: "Kommentar: Maschinen, die schreiben",
    topic: "Opinion",
    text: [
      "Kaum eine Technologie ist in so kurzer Zeit derart kontrovers diskutiert worden wie die künstliche Intelligenz, die Texte verfasst. Während die einen von einer Revolution der Wissensarbeit sprechen, warnen die anderen vor einer Flut austauschbarer Inhalte.",
      "Beide Positionen greifen meines Erachtens zu kurz. Ein Werkzeug ist nur so gut wie derjenige, der es benutzt. Wer sich gedankenlos auf maschinell erzeugte Texte verlässt, läuft Gefahr, das eigene Urteilsvermögen verkümmern zu lassen.",
      "Gleichwohl wäre es fahrlässig, die Chancen zu ignorieren. Gerade beim Sprachenlernen kann ein geduldiges Gegenüber, das rund um die Uhr zur Verfügung steht, wertvolle Dienste leisten, vorausgesetzt, man prüft dessen Antworten kritisch.",
    ],
    gloss: { kaum: "hardly", derart: "so, to such an extent", "künstliche intelligenz": "artificial intelligence", verfasst: "writes, composes", wissensarbeit: "knowledge work", warnen: "warn", flut: "flood", austauschbarer: "interchangeable", "greifen zu kurz": "fall short", "meines erachtens": "in my view", werkzeug: "tool", derjenige: "the one", gedankenlos: "thoughtlessly", erzeugte: "generated", "verlässt sich": "relies", "läuft gefahr": "runs the risk", urteilsvermögen: "judgement", verkümmern: "waste away", gleichwohl: "nevertheless", fahrlässig: "negligent", geduldiges: "patient", gegenüber: "counterpart", "rund um die uhr": "around the clock", "zur verfügung steht": "is available", "dienste leisten": "be of service", vorausgesetzt: "provided", prüft: "checks", dessen: "its (its answers)" },
    questions: [
      ["Was ist die Meinung des Autors?", ["KI ist nur gefährlich.", "KI ist nur eine Revolution.", "Beide Extrempositionen greifen zu kurz."], 2, "Beide Positionen greifen meines Erachtens zu kurz."],
      ["Welche Gefahr nennt der Autor?", ["Das eigene Urteilsvermögen kann verkümmern.", "Computer werden zu teuer.", "Niemand lernt mehr Sprachen."], 0, "das eigene Urteilsvermögen verkümmern zu lassen"],
      ["Unter welcher Bedingung ist KI beim Lernen nützlich?", ["Wenn man ihre Antworten kritisch prüft", "Wenn man sie nur nachts nutzt", "Unter keiner Bedingung"], 0, "vorausgesetzt, man prüft dessen Antworten kritisch"],
    ],
  },
];

export const textsById = new Map(TEXTS.map(t => [t.id, t]));
