// Sentences for word order (Satzbau), writing and dictation. DeutschFuchs's
// own examples, written for this app.
//
// One line per sentence: level | rule | German | English [| other correct orders]
// Words joined with _ stay together as one tile ("am_Wochenende").
// Other correct orders are separated by ";;" and use the same tiles.

export const RULES = {
  v2: { name: "Verb second", tip: "The conjugated verb is always the second element. Whatever you put first (time, place, an object), the subject moves to just after the verb." },
  "q-w": { name: "W-questions", tip: "Question word first, verb second, then the subject." },
  "q-yn": { name: "Yes/no questions", tip: "Verb first, subject second. No helper like English 'do'." },
  neg: { name: "nicht and kein", tip: "kein replaces ein or no article. nicht goes before the part it negates, or near the end when it negates the whole verb." },
  sep: { name: "Separable verbs", tip: "The conjugated stem sits in second place, the prefix (auf, an, ab…) jumps to the very end of the clause." },
  modal: { name: "Modal verbs", tip: "The modal (können, müssen, möchten…) is conjugated in second place, the other verb waits at the end as an infinitive." },
  perf: { name: "Perfekt", tip: "haben or sein in second place, the participle at the very end: the verb bracket." },
  prat: { name: "Simple past", tip: "Same order as the present: the past-tense verb in second place." },
  weil: { name: "weil, dass, ob, wenn", tip: "After a subordinating conjunction the conjugated verb goes to the end of its clause." },
  "sub-first": { name: "Subordinate clause first", tip: "A whole subordinate clause counts as position one, so the main clause starts with its verb right after the comma: verb, comma, verb." },
  obj: { name: "Objects", tip: "Two nouns: dative (person) before accusative (thing). Two pronouns: accusative before dative. Pronouns come before nouns." },
  twoway: { name: "Wo? vs Wohin?", tip: "Movement to a place (legen, stellen, hängen) takes the accusative; being in a place (liegen, stehen, hängen) takes the dative." },
  tekamolo: { name: "Te-Ka-Mo-Lo", tip: "In the middle of the sentence, adverbials usually go: time, cause, manner, place (when, why, how, where)." },
  refl: { name: "Reflexive verbs", tip: "The reflexive pronoun (mich, dich, sich, uns…) comes right after the conjugated verb, or after the subject when the subject follows the verb." },
  comp: { name: "Comparisons", tip: "Comparative + als: größer als, schneller als." },
  rel: { name: "Relative clauses", tip: "The relative pronoun takes its gender from the noun and its case from its job inside the clause. The verb goes to the end." },
  "um-zu": { name: "um … zu, damit", tip: "um … zu + infinitive at the end when both halves share a subject; damit + verb at the end when they don't." },
  "zu-inf": { name: "zu + infinitive", tip: "zu comes right before the infinitive at the end. Separable verbs take it in the middle: aufzustehen, anzurufen." },
  konj2: { name: "Konjunktiv II", tip: "würde + infinitive at the end, or hätte, wäre, könnte in second place. In wenn-clauses the verb still goes to the end." },
  passive: { name: "Passive", tip: "werden in second place, the participle at the end. Perfect passive: ist … worden. With a modal: muss … werden." },
  futur: { name: "Future", tip: "werden in second place, the infinitive at the end." },
  conj: { name: "deshalb, trotzdem, sonst", tip: "These are adverbs, not conjunctions: they take position one, so the verb comes right after them." },
  gen: { name: "Genitive prepositions", tip: "wegen, trotz, während, statt take the genitive: wegen des Wetters." },
  lassen: { name: "lassen", tip: "lassen + infinitive at the end: having something done. In the perfect it becomes a double infinitive: hat … reparieren lassen." },
  dinf: { name: "Double infinitive", tip: "Modal verbs in the perfect use the infinitive, not the participle: hat arbeiten müssen. In a subordinate clause hat jumps in front of the two infinitives." },
  twopart: { name: "Two-part conjunctions", tip: "je … desto, sowohl … als auch, weder … noch, entweder … oder. After desto the verb comes next." },
  "als-ob": { name: "als ob", tip: "als ob + verb at the end in Konjunktiv II. Short form: als + verb straight after (als wüsste er nichts)." },
  k1: { name: "Reported speech", tip: "Konjunktiv I (er habe, sie sei, er komme) marks words as reported, mostly in news and formal writing." },
  partattr: { name: "Participle phrases", tip: "Formal German packs a whole clause in front of a noun: die von der Regierung beschlossenen Maßnahmen = the measures that the government passed." },
  nominal: { name: "Nominal style", tip: "Formal writing turns verbs into nouns: nach Abschluss des Studiums instead of nachdem sie das Studium abgeschlossen hatte." },
  "sein-zu": { name: "sein + zu", tip: "ist … zu + infinitive means must be or can be done: Die Rechnung ist zu bezahlen." },
  inversion: { name: "Conditional without wenn", tip: "Drop wenn and put the verb first: Sollten Sie Fragen haben, … = If you have questions, …" },
};

const RAW = `
A1|v2|Ich wohne in_Berlin.|I live in Berlin.|In_Berlin wohne ich.
A1|v2|Wir lernen heute Deutsch.|We're learning German today.|Heute lernen wir Deutsch.
A1|v2|Heute spiele ich Fußball.|Today I'm playing football.|Ich spiele heute Fußball.
A1|v2|Am_Wochenende besuche ich meine_Eltern.|At the weekend I visit my parents.|Ich besuche am_Wochenende meine_Eltern.
A1|v2|Meine_Schwester hat zwei_Kinder.|My sister has two children.
A1|q-w|Wo wohnst du?|Where do you live?
A1|q-w|Woher kommt ihr?|Where are you all from?
A1|q-w|Was trinkst du gern?|What do you like to drink?
A1|q-w|Wie_viel kostet das?|How much does that cost?
A1|q-yn|Hast du einen_Bruder?|Do you have a brother?
A1|q-yn|Sprechen Sie Englisch?|Do you speak English?
A1|neg|Ich trinke keinen_Kaffee.|I don't drink coffee.
A1|neg|Das ist nicht mein_Auto.|That's not my car.
A1|neg|Er kommt heute nicht.|He isn't coming today.|Heute kommt er nicht.
A1|sep|Ich stehe um_sieben_Uhr auf.|I get up at seven.|Um_sieben_Uhr stehe ich auf.
A1|sep|Der_Zug fährt um_acht ab.|The train leaves at eight.|Um_acht fährt der_Zug ab.
A1|sep|Rufst du mich morgen an?|Will you call me tomorrow?
A1|modal|Ich möchte einen_Kaffee bestellen.|I'd like to order a coffee.
A1|modal|Kannst du mir helfen?|Can you help me?
A1|modal|Wir müssen jetzt gehen.|We have to go now.|Jetzt müssen wir gehen.
A2|perf|Ich habe gestern einen_Film gesehen.|I saw a film yesterday.|Gestern habe ich einen_Film gesehen.
A2|perf|Wir sind nach_Hamburg gefahren.|We went to Hamburg.
A2|perf|Hast du schon gegessen?|Have you eaten yet?
A2|perf|Sie ist um_zehn aufgestanden.|She got up at ten.|Um_zehn ist sie aufgestanden.
A2|weil|Ich bleibe zu_Hause, weil ich krank bin.|I'm staying home because I'm sick.|Weil ich krank bin, bleibe ich zu_Hause.
A2|weil|Ich glaube, dass er heute kommt.|I think he's coming today.
A2|weil|Weißt du, ob der_Laden heute offen ist?|Do you know if the shop is open today?
A2|sub-first|Wenn es regnet, bleiben wir zu_Hause.|If it rains, we stay home.|Wir bleiben zu_Hause, wenn es regnet.
A2|obj|Ich gebe meiner_Mutter die_Blumen.|I'm giving my mother the flowers.
A2|obj|Ich gebe sie ihr.|I'm giving them to her.
A2|obj|Kannst du mir das_Buch geben?|Can you give me the book?
A2|twoway|Ich lege das_Handy auf_den_Tisch.|I'm putting the phone on the table.
A2|twoway|Das_Handy liegt auf_dem_Tisch.|The phone is lying on the table.|Auf_dem_Tisch liegt das_Handy.
A2|tekamolo|Ich fahre morgen mit_dem_Bus zur_Arbeit.|Tomorrow I'm taking the bus to work.|Morgen fahre ich mit_dem_Bus zur_Arbeit.
A2|prat|Als_Kind wollte ich Pilot werden.|As a child I wanted to be a pilot.|Ich wollte als_Kind Pilot werden.
A2|prat|Ich konnte gestern nicht kommen.|I couldn't come yesterday.|Gestern konnte ich nicht kommen.
A2|refl|Ich freue mich auf_das_Wochenende.|I'm looking forward to the weekend.
A2|refl|Wir treffen uns um_sechs vor_dem_Kino.|We're meeting at six outside the cinema.|Um_sechs treffen wir uns vor_dem_Kino.
A2|comp|Mein_Bruder ist größer als ich.|My brother is taller than me.
A2|modal|Ich muss morgen früh aufstehen.|I have to get up early tomorrow.|Morgen muss ich früh aufstehen.
B1|sub-first|Nachdem ich gegessen hatte, ging ich spazieren.|After I had eaten, I went for a walk.|Ich ging spazieren, nachdem ich gegessen hatte.
B1|sub-first|Als ich jung war, habe ich in_Köln gewohnt.|When I was young, I lived in Cologne.|Ich habe in_Köln gewohnt, als ich jung war.
B1|sub-first|Obwohl es regnet, gehen wir joggen.|Although it's raining, we're going jogging.|Wir gehen joggen, obwohl es regnet.
B1|rel|Das ist der_Mann, dem ich geholfen habe.|That's the man I helped.
B1|rel|Die_Stadt, in_der ich wohne, ist sehr schön.|The city I live in is very pretty.
B1|um-zu|Ich lerne Deutsch, um in_Wien zu arbeiten.|I'm learning German in order to work in Vienna.|Um in_Wien zu arbeiten, lerne ich Deutsch.
B1|um-zu|Ich spreche langsam, damit du mich verstehst.|I'm speaking slowly so that you understand me.
B1|zu-inf|Es ist schwer, früh aufzustehen.|It's hard to get up early.
B1|zu-inf|Ich habe keine_Lust, heute zu kochen.|I don't feel like cooking today.
B1|konj2|Wenn ich mehr_Zeit hätte, würde ich mehr reisen.|If I had more time, I'd travel more.|Ich würde mehr reisen, wenn ich mehr_Zeit hätte.
B1|konj2|Könnten Sie mir bitte helfen?|Could you help me, please?
B1|passive|Das_Haus wird gerade renoviert.|The house is being renovated right now.|Gerade wird das_Haus renoviert.
B1|passive|Die_Brücke ist 1990 gebaut worden.|The bridge was built in 1990.|1990 ist die_Brücke gebaut worden.
B1|futur|Ich werde dich morgen anrufen.|I'll call you tomorrow.|Morgen werde ich dich anrufen.
B1|weil|Ich weiß nicht, wann der_Zug ankommt.|I don't know when the train gets in.
B1|conj|Ich bin müde, deshalb gehe ich ins_Bett.|I'm tired, so I'm going to bed.
B1|conj|Es ist kalt, trotzdem gehen wir schwimmen.|It's cold, but we're going swimming anyway.
B1|dinf|Ich habe gestern arbeiten müssen.|I had to work yesterday.|Gestern habe ich arbeiten müssen.
B1|gen|Wegen_des_Wetters bleiben wir zu_Hause.|Because of the weather we're staying home.|Wir bleiben wegen_des_Wetters zu_Hause.
B1|lassen|Ich lasse mein_Auto reparieren.|I'm having my car repaired.
B2|twopart|Je mehr ich übe, desto besser spreche ich.|The more I practise, the better I speak.
B2|twopart|Sowohl mein_Bruder als_auch meine_Schwester spielen Klavier.|Both my brother and my sister play piano.
B2|twopart|Ich habe weder Zeit noch Geld.|I have neither time nor money.
B2|passive|Der_Vertrag muss bis_Freitag unterschrieben werden.|The contract has to be signed by Friday.|Bis_Freitag muss der_Vertrag unterschrieben werden.
B2|dinf|Ich weiß, dass er nicht hat kommen können.|I know that he wasn't able to come.
B2|konj2|Wenn ich das gewusst hätte, wäre ich früher gekommen.|If I'd known that, I'd have come earlier.|Ich wäre früher gekommen, wenn ich das gewusst hätte.
B2|als-ob|Er tut so, als_ob er nichts wüsste.|He acts as if he knew nothing.
B2|zu-inf|Sie ging, ohne sich zu verabschieden.|She left without saying goodbye.
B2|zu-inf|Statt zu lernen, spielt er Videospiele.|Instead of studying, he plays video games.|Er spielt Videospiele, statt zu lernen.
B2|rel|Das ist alles, was ich weiß.|That's all I know.
B2|rel|Der_Mann, dessen_Auto gestohlen wurde, ruft die_Polizei.|The man whose car was stolen calls the police.
B2|obj|Ich habe es ihm gestern gegeben.|I gave it to him yesterday.|Gestern habe ich es ihm gegeben.
B2|sub-first|Bevor du gehst, musst du die_Tür abschließen.|Before you go, you have to lock the door.|Du musst die_Tür abschließen, bevor du gehst.
B2|weil|Man lernt eine_Sprache am_besten, indem man sie spricht.|You learn a language best by speaking it.
B2|zu-inf|Es lohnt sich, früh zu buchen.|It's worth booking early.
B2|konj2|An_deiner_Stelle würde ich das nicht machen.|In your place I wouldn't do that.|Ich würde das an_deiner_Stelle nicht machen.
C1|k1|Der_Minister sagte, er habe davon nichts gewusst.|The minister said he had known nothing about it.
C1|k1|Sie behauptet, sie sei krank gewesen.|She claims she was ill.
C1|partattr|Die von_der_Regierung beschlossenen Maßnahmen treten morgen in_Kraft.|The measures passed by the government take effect tomorrow.|Morgen treten die von_der_Regierung beschlossenen Maßnahmen in_Kraft.
C1|partattr|Der seit_Jahren geplante Bahnhof wird endlich gebaut.|The station planned for years is finally being built.|Endlich wird der seit_Jahren geplante Bahnhof gebaut.
C1|nominal|Nach_Abschluss_des_Studiums begann sie bei_einer_Bank.|After finishing her degree she started at a bank.|Sie begann nach_Abschluss_des_Studiums bei_einer_Bank.
C1|nominal|Das neue_Gesetz tritt nächstes_Jahr in_Kraft.|The new law takes effect next year.|Nächstes_Jahr tritt das neue_Gesetz in_Kraft.
C1|sein-zu|Die_Rechnung ist bis_Montag zu bezahlen.|The bill is to be paid by Monday.|Bis_Montag ist die_Rechnung zu bezahlen.
C1|refl|Das lässt sich leicht erklären.|That's easy to explain.
C1|inversion|Sollten Sie Fragen haben, rufen Sie uns an.|Should you have any questions, give us a call.
C1|passive|Das_Problem hätte vermieden werden können.|The problem could have been avoided.
C1|twopart|So schwer es auch ist, wir geben nicht auf.|However hard it is, we won't give up.
C1|dinf|Er war enttäuscht, weil er nicht hatte mitfahren dürfen.|He was disappointed because he hadn't been allowed to come along.
C1|weil|Wir bleiben hier, zumal es draußen stürmt.|We're staying here, especially as it's stormy outside.
C1|gen|Ungeachtet_der_Kritik hielt er an_seinem_Plan fest.|Despite the criticism, he stuck to his plan.|Er hielt ungeachtet_der_Kritik an_seinem_Plan fest.
`;

const clean = s => s.replace(/_/g, " ").replace(/[.?!]$/, "");
/** The tiles of a sentence in order: commas and final punctuation dropped. */
export const tilesOf = s => s.replace(/[.?!]$/, "").replace(/,/g, "").split(/\s+/).filter(Boolean);

export const SENTENCES = RAW.trim().split("\n").map((line, i) => {
  const [level, rule, de, en, alts = ""] = line.split("|");
  return {
    id: `s${i + 1}`,
    level,
    rule,
    de: clean(de),
    en,
    tiles: tilesOf(de),
    alts: alts ? alts.split(";;").map(a => clean(a.trim())) : [],
    end: /[?!]$/.test(de) ? de.slice(-1) : ".",
  };
});
