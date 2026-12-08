// Wurzeln: root verbs and what their prefixes do to them.
//
// German builds most of its vocabulary from a few hundred root verbs. A
// prefix (Vorsilbe) bends the root's meaning, and the same prefixes turn up
// again in the nouns made from them: kommen → ankommen → die Ankunft.
//
// PREFIXES  each prefix, its usual meaning and how it behaves:
//   sep     separable: stressed, splits off in a main clause
//           (ich komme an) and takes ge- in the middle (angekommen)
//   insep   inseparable: unstressed, never splits, no ge- (bekommen)
//   both    über, unter, um, durch: separable when literal, inseparable
//           when figurative; each verb says which with sep: true/false
//   noun    only shows up here in nouns (Unfall, Rückfahrt, Inhalt)
//
// ROOTS  one family per root verb:
//   inf, en, er (present er-form), part, aux (h haben, s sein), level
//   stem    the shape the root takes in its nouns (kommen → -kunft)
//   verbs   { p: prefix, en, aux?, sep?, sich?, mid?, lit? }
//           aux overrides the root's when it differs (ankommen s,
//           bekommen h); sich marks a reflexive verb; mid is a second
//           prefix between the first and the root (miss|ver|stehen)
//   nouns   { de, g: m|f|n|pl, en, p: prefix, lit? }
//           de starts with the prefix, so it can be coloured apart from
//           the root; lit is the word taken literally, piece by piece

export const PREFIX_TYPES = {
  sep: { name: "Separable", de: "trennbar", tip: "Stressed. Splits off and goes to the end: ich komme morgen an. Perfect puts ge- in the middle: angekommen." },
  insep: { name: "Inseparable", de: "untrennbar", tip: "Never stressed, never splits: ich bekomme. No ge- in the perfect: bekommen." },
  both: { name: "Either", de: "beides", tip: "Separable when the meaning is literal (über|setzen: ferry across), inseparable when figurative (übersetzen: translate)." },
  noun: { name: "Nouns only", de: "nur Nomen", tip: "Turns up at the front of nouns rather than verbs." },
};

export const PREFIXES = [
  // separable
  { id: "ab", type: "sep", means: "off, away, down; finishing", tip: "Something leaves or comes off: abfahren (drive off = depart), abnehmen (take off; lose weight)." },
  { id: "an", type: "sep", means: "on, at, towards; starting", tip: "Contact or arrival: ankommen (come at = arrive), anmachen (switch on), anziehen (pull on = put on clothes)." },
  { id: "auf", type: "sep", means: "up, open; onto", tip: "Upwards or opening: aufstehen (stand up), aufmachen (open), aufschreiben (write down = up onto paper)." },
  { id: "aus", type: "sep", means: "out; to the end", tip: "Out of something, or all the way through: ausgehen (go out), aussprechen (speak out = pronounce), aushalten (hold out = endure)." },
  { id: "bei", type: "sep", means: "by, alongside, adding", tip: "Being beside or adding to: beitragen (carry to = contribute), beistehen (stand by someone)." },
  { id: "ein", type: "sep", means: "in, into", tip: "Going in: einziehen (move in), einfallen (fall in = occur to you), die Einkünfte (comings-in = income)." },
  { id: "fest", type: "sep", means: "firm, fixed", tip: "Making something fixed: festhalten (hold tight), festnehmen (take firmly = arrest)." },
  { id: "fort", type: "sep", means: "onward, continuing", tip: "Carrying on: fortsetzen (set onward = continue)." },
  { id: "her", type: "sep", means: "here, towards the speaker", tip: "Movement towards me. Its partner hin is away from me: komm her! / geh hin!" },
  { id: "hin", type: "sep", means: "there, away from the speaker; down", tip: "Movement away from me: hinfallen (fall down), hinlegen (lay down)." },
  { id: "los", type: "sep", means: "off, starting", tip: "Setting off: losfahren (drive off), losgehen (get going)." },
  { id: "mit", type: "sep", means: "along, with", tip: "Doing it together: mitkommen (come along), mitmachen (join in)." },
  { id: "nach", type: "sep", means: "after; copying; checking", tip: "Following behind or checking: nachmachen (copy), nachsehen (look after = check), nachgeben (give after = give in)." },
  { id: "vor", type: "sep", means: "before, in front, ahead", tip: "In front or in advance: vorschlagen (strike before = suggest), vorziehen (pull ahead = prefer), die Vorsicht (looking ahead = caution)." },
  { id: "voraus", type: "sep", means: "ahead, in advance", tip: "voraussetzen (set ahead = presuppose), die Voraussetzung (requirement)." },
  { id: "vorbei", type: "sep", means: "past, by", tip: "vorbeifahren (drive past), vorbeikommen (drop by)." },
  { id: "weg", type: "sep", means: "away, gone", tip: "Away from here: weggehen (go away), wegfahren (drive away)." },
  { id: "weiter", type: "sep", means: "further, on", tip: "Keep going: weitermachen (carry on), weitergeben (pass on)." },
  { id: "wieder", type: "sep", means: "again, back", tip: "wiedersehen (see again). One exception is inseparable: wiederholen (repeat)." },
  { id: "zu", type: "sep", means: "to, towards; closed; adding", tip: "Towards something, or shut: zuhören (listen to), zumachen (close), zunehmen (take on = gain weight), die Zukunft (the coming-towards = future)." },
  { id: "zurück", type: "sep", means: "back", tip: "zurückkommen (come back), zurückgeben (give back)." },
  { id: "zusammen", type: "sep", means: "together", tip: "zusammenkommen (come together), die Zusammenkunft (gathering)." },
  { id: "teil", type: "sep", means: "part", tip: "teilnehmen (take part)." },
  { id: "fern", type: "sep", means: "far, distant", tip: "fernsehen (far-see = watch TV), das Fernsehen (television)." },
  { id: "still", type: "sep", means: "still", tip: "stillstehen (stand still), der Stillstand (standstill)." },
  // inseparable
  { id: "be", type: "insep", means: "acting on something; makes a verb take an object", tip: "Turns a verb into one that does something to something: sprechen (speak) → etwas besprechen (discuss it), suchen → jemanden besuchen (visit someone). Careful: bekommen means to get, not to become." },
  { id: "ent", type: "insep", means: "away, out of, escaping; coming into being", tip: "Getting away or undoing: entkommen (escape), entziehen (take away). Also beginnings: entstehen (come into being)." },
  { id: "er", type: "insep", means: "achieving a result; all the way", tip: "The action succeeds or completes: erfahren (travel through = experience, find out), erhalten (receive), erziehen (pull up = raise a child). Taken to the end it can kill: erschlagen (strike dead)." },
  { id: "ge", type: "insep", means: "an old prefix: together, completed", tip: "Mostly fossilised, so learn the words as they are: gefallen (to please), gehören (to belong), gestehen (to confess), das Gespräch (conversation)." },
  { id: "miss", type: "insep", means: "wrong, mis-", tip: "Just like English mis-: missverstehen (misunderstand)." },
  { id: "ver", type: "insep", means: "wrong; away, gone; changed; to the end", tip: "The biggest one. Often a mistake (sich verfahren: drive wrong = get lost, sich versprechen: misspeak), something gone (vergehen: pass, verkommen: decay), or a change (verkaufen: buy → sell)." },
  { id: "zer", type: "insep", means: "to pieces, apart", tip: "Destruction: zerfallen (fall apart), zerlegen (take apart), zerschlagen (smash)." },
  { id: "wider", type: "insep", means: "against", tip: "Opposing: widersprechen (speak against = contradict), widerstehen (resist), der Widerstand (resistance)." },
  // either
  { id: "über", type: "both", means: "over, across; too much; again", tip: "Separable when you really go over something (über|setzen: ferry across). Inseparable for the figurative meanings: übersetzen (translate), übersehen (overlook), übernehmen (take over)." },
  { id: "unter", type: "both", means: "under, below; among", tip: "Separable when literal (unter|gehen: go under, sink). Inseparable when figurative: unterschreiben (sign = write under), unterhalten (entertain), untersuchen (examine)." },
  { id: "um", type: "both", means: "around; over, changing", tip: "Separable for turning or changing (umziehen: move house, umfallen: fall over). Inseparable for going around something (umgehen: bypass, umgeben: surround)." },
  { id: "durch", type: "both", means: "through", tip: "Separable for going through (sich durchsetzen: push through = prevail). Inseparable for doing something thoroughly (durchsuchen: search through)." },
  // only in nouns here
  { id: "un", type: "noun", means: "un-, bad", tip: "der Unfall (bad fall = accident)." },
  { id: "rück", type: "noun", means: "back (zurück in a noun)", tip: "die Rückfahrt (return trip), die Rücksicht (looking back = consideration), der Rückschlag (setback)." },
  { id: "gegen", type: "noun", means: "against, opposite", tip: "der Gegenstand (what stands against you = object), der Gegensatz (opposite)." },
  { id: "in", type: "noun", means: "in", tip: "der Inhalt (what's held in = content)." },
  { id: "nieder", type: "noun", means: "down", tip: "die Niederlage (laid down = defeat)." },
  { id: "überein", type: "noun", means: "in agreement", tip: "die Übereinkunft (coming into agreement = agreement)." },
];

export const prefixById = new Map(PREFIXES.map(p => [p.id, p]));

export const ROOTS = [
  {
    inf: "kommen", en: "to come", er: "kommt", part: "gekommen", aux: "s", level: "A1",
    stem: "-kunft", stemEn: "a coming",
    verbs: [
      { p: "an", en: "to arrive", lit: "come at" },
      { p: "be", en: "to get, to receive", aux: "h", lit: "come to (have)" },
      { p: "mit", en: "to come along" },
      { p: "zurück", en: "to come back" },
      { p: "vor", en: "to happen, to occur; to seem", lit: "come forward" },
      { p: "aus", en: "to get by; to get along (with someone)", lit: "come out (fine)" },
      { p: "her", en: "to come here; to come from" },
      { p: "um", en: "to die, to be killed (in an accident)", sep: true, lit: "come over (and down)" },
      { p: "ver", en: "to decay, to go to ruin", lit: "come wrong" },
      { p: "ent", en: "to escape", lit: "come away" },
      { p: "zusammen", en: "to come together, to meet" },
      { p: "vorbei", en: "to drop by, to come past" },
    ],
    nouns: [
      { de: "Zukunft", g: "f", en: "future", p: "zu", lit: "the coming-towards" },
      { de: "Ankunft", g: "f", en: "arrival", p: "an", lit: "the coming-at" },
      { de: "Herkunft", g: "f", en: "origin, ancestry", p: "her", lit: "where you come from" },
      { de: "Auskunft", g: "f", en: "information", p: "aus", lit: "what comes out (when you ask)" },
      { de: "Unterkunft", g: "f", en: "accommodation", p: "unter", lit: "coming under (a roof)" },
      { de: "Zusammenkunft", g: "f", en: "gathering, meeting", p: "zusammen", lit: "coming together" },
      { de: "Übereinkunft", g: "f", en: "agreement", p: "überein", lit: "coming into agreement" },
      { de: "Einkünfte", g: "pl", en: "income", p: "ein", lit: "comings-in: money coming in" },
      { de: "Einkommen", g: "n", en: "income, salary", p: "ein", lit: "the coming-in" },
      { de: "Abkommen", g: "n", en: "treaty, agreement", p: "ab" },
      { de: "Vorkommen", g: "n", en: "occurrence; (mineral) deposit", p: "vor" },
      { de: "Nachkomme", g: "m", en: "descendant", p: "nach", lit: "one who comes after" },
    ],
  },
  {
    inf: "gehen", en: "to go, to walk", er: "geht", part: "gegangen", aux: "s", level: "A1",
    stem: "-gang", stemEn: "a going, a passage",
    verbs: [
      { p: "aus", en: "to go out" },
      { p: "weg", en: "to go away, to leave" },
      { p: "mit", en: "to go along" },
      { p: "zurück", en: "to go back; to decline" },
      { p: "los", en: "to get going, to start" },
      { p: "vor", en: "to proceed; (clock) to be fast", lit: "go ahead" },
      { p: "unter", en: "to sink; (sun) to set", sep: true, lit: "go under" },
      { p: "auf", en: "to rise (sun); to open up", lit: "go up" },
      { p: "an", en: "to concern; to switch on", aux: "h", lit: "go at (you)" },
      { p: "ein", en: "to shrink; (plant) to die; to enter into", lit: "go in" },
      { p: "um", en: "mit etwas umgehen: to deal with, to handle", sep: true, aux: "s", lit: "go around with" },
      { p: "um", en: "to bypass, to get around (a rule)", sep: false, aux: "h", lit: "go around" },
      { p: "ver", en: "to pass (time), to fade", lit: "go away" },
      { p: "be", en: "to commit (a crime); to celebrate (an occasion)", aux: "h" },
      { p: "ent", en: "to escape; to miss (es entgeht mir)", lit: "go away from" },
    ],
    nouns: [
      { de: "Ausgang", g: "m", en: "exit", p: "aus", lit: "going out" },
      { de: "Eingang", g: "m", en: "entrance", p: "ein", lit: "going in" },
      { de: "Untergang", g: "m", en: "sinking, downfall", p: "unter", lit: "going under" },
      { de: "Aufgang", g: "m", en: "rising (sun); stairway up", p: "auf" },
      { de: "Umgang", g: "m", en: "dealings, handling (of something)", p: "um" },
      { de: "Vorgang", g: "m", en: "process, procedure", p: "vor", lit: "going-forward" },
      { de: "Zugang", g: "m", en: "access", p: "zu", lit: "way towards" },
      { de: "Übergang", g: "m", en: "transition; crossing", p: "über", lit: "going over" },
      { de: "Durchgang", g: "m", en: "passageway", p: "durch" },
      { de: "Rückgang", g: "m", en: "decline, drop", p: "rück", lit: "going back" },
      { de: "Vergangenheit", g: "f", en: "the past", p: "ver", lit: "what has gone away" },
    ],
  },
  {
    inf: "stehen", en: "to stand", er: "steht", part: "gestanden", aux: "h", level: "A1",
    stem: "-stand", stemEn: "a standing, a state",
    verbs: [
      { p: "auf", en: "to get up, to stand up", aux: "s" },
      { p: "ver", en: "to understand", lit: "stand before (it)" },
      { p: "miss", mid: "ver", en: "to misunderstand", lit: "wrong-understand" },
      { p: "be", en: "to pass (an exam); to exist; bestehen aus: to consist of" },
      { p: "ent", en: "to arise, to come into being", aux: "s" },
      { p: "ge", en: "to confess" },
      { p: "wider", en: "to resist", lit: "stand against" },
      { p: "über", en: "to survive, to get through", sep: false, lit: "stand over" },
      { p: "aus", en: "nicht ausstehen können: can't stand (someone)", lit: "stand out (to the end)" },
      { p: "zu", en: "to be entitled to (das steht dir zu)" },
      { p: "bei", en: "to stand by (someone), to support" },
      { p: "fest", en: "to be certain, to be fixed" },
      { p: "still", en: "to stand still" },
    ],
    nouns: [
      { de: "Verstand", g: "m", en: "mind, reason", p: "ver" },
      { de: "Zustand", g: "m", en: "condition, state", p: "zu" },
      { de: "Abstand", g: "m", en: "distance, gap", p: "ab", lit: "standing off" },
      { de: "Umstand", g: "m", en: "circumstance", p: "um", lit: "what stands around" },
      { de: "Widerstand", g: "m", en: "resistance", p: "wider", lit: "standing against" },
      { de: "Aufstand", g: "m", en: "uprising", p: "auf", lit: "standing up" },
      { de: "Vorstand", g: "m", en: "board of directors", p: "vor", lit: "those who stand in front" },
      { de: "Bestand", g: "m", en: "stock, inventory", p: "be" },
      { de: "Anstand", g: "m", en: "decency", p: "an" },
      { de: "Gegenstand", g: "m", en: "object, item", p: "gegen", lit: "what stands against you" },
      { de: "Stillstand", g: "m", en: "standstill", p: "still" },
      { de: "Geständnis", g: "n", en: "confession", p: "ge" },
      { de: "Missverständnis", g: "n", en: "misunderstanding", p: "miss" },
    ],
  },
  {
    inf: "sprechen", en: "to speak", er: "spricht", part: "gesprochen", aux: "h", level: "A1",
    stem: "-spruch, -sprache", stemEn: "a saying, speech",
    verbs: [
      { p: "be", en: "to discuss", lit: "speak about (it)" },
      { p: "ver", en: "to promise; sich versprechen: to misspeak", lit: "speak away (your word)" },
      { p: "wider", en: "to contradict", lit: "speak against" },
      { p: "ent", en: "to correspond to, to match" },
      { p: "an", en: "to speak to, to address; to appeal to" },
      { p: "aus", en: "to pronounce; to express", lit: "speak out" },
      { p: "ab", en: "to arrange, to agree on" },
      { p: "nach", en: "to repeat (after someone)", lit: "speak after" },
      { p: "zu", en: "to award; to encourage (Mut zusprechen)" },
    ],
    nouns: [
      { de: "Aussprache", g: "f", en: "pronunciation", p: "aus", lit: "speaking out" },
      { de: "Besprechung", g: "f", en: "meeting, discussion", p: "be" },
      { de: "Versprechen", g: "n", en: "promise", p: "ver" },
      { de: "Widerspruch", g: "m", en: "contradiction; objection", p: "wider", lit: "speaking against" },
      { de: "Anspruch", g: "m", en: "claim, entitlement; standard", p: "an" },
      { de: "Absprache", g: "f", en: "arrangement, agreement", p: "ab" },
      { de: "Ansprache", g: "f", en: "speech, address", p: "an" },
      { de: "Einspruch", g: "m", en: "objection, appeal", p: "ein", lit: "speaking in" },
      { de: "Zuspruch", g: "m", en: "encouragement; popularity", p: "zu" },
      { de: "Gespräch", g: "n", en: "conversation", p: "ge", lit: "speaking together" },
    ],
  },
  {
    inf: "nehmen", en: "to take", er: "nimmt", part: "genommen", aux: "h", level: "A1",
    stem: "-nahme", stemEn: "a taking",
    verbs: [
      { p: "an", en: "to accept; to assume", lit: "take on" },
      { p: "ab", en: "to lose weight; to take off; to pick up (the phone)", lit: "take off" },
      { p: "zu", en: "to gain weight; to increase", lit: "take on more" },
      { p: "auf", en: "to record; to take in, to admit", lit: "take up" },
      { p: "mit", en: "to take along" },
      { p: "teil", en: "to take part", lit: "take a part" },
      { p: "vor", en: "sich etwas vornehmen: to plan, to resolve to do", lit: "take before (yourself)" },
      { p: "unter", en: "to undertake, to do (an activity)", sep: false },
      { p: "über", en: "to take over", sep: false },
      { p: "be", en: "sich benehmen: to behave", sich: true },
      { p: "ent", en: "to take from; to gather (from a text)", lit: "take away from" },
      { p: "fest", en: "to arrest", lit: "take firmly" },
    ],
    nouns: [
      { de: "Annahme", g: "f", en: "assumption; acceptance", p: "an" },
      { de: "Abnahme", g: "f", en: "decrease; inspection, sign-off", p: "ab" },
      { de: "Zunahme", g: "f", en: "increase", p: "zu" },
      { de: "Aufnahme", g: "f", en: "recording; photo; admission", p: "auf", lit: "taking up" },
      { de: "Teilnahme", g: "f", en: "participation", p: "teil" },
      { de: "Ausnahme", g: "f", en: "exception", p: "aus", lit: "what's taken out" },
      { de: "Übernahme", g: "f", en: "takeover", p: "über" },
      { de: "Festnahme", g: "f", en: "arrest", p: "fest" },
      { de: "Unternehmen", g: "n", en: "company, enterprise", p: "unter", lit: "what's undertaken" },
      { de: "Benehmen", g: "n", en: "behaviour, manners", p: "be" },
    ],
  },
  {
    inf: "geben", en: "to give", er: "gibt", part: "gegeben", aux: "h", level: "A1",
    stem: "-gabe", stemEn: "a giving",
    verbs: [
      { p: "auf", en: "to give up; to post (a letter), to check in (luggage)" },
      { p: "an", en: "to state, to give (details); to show off" },
      { p: "ab", en: "to hand in, to hand over", lit: "give off" },
      { p: "aus", en: "to spend (money)", lit: "give out" },
      { p: "zu", en: "to admit", lit: "give to (the truth)" },
      { p: "nach", en: "to give in, to yield", lit: "give after" },
      { p: "ein", en: "to enter, to input (data)", lit: "give in" },
      { p: "zurück", en: "to give back" },
      { p: "weiter", en: "to pass on" },
      { p: "um", en: "to surround", sep: false, lit: "give around" },
      { p: "ver", en: "to forgive; to award (a prize)", lit: "give away (the guilt)" },
      { p: "er", en: "to result in; sich ergeben: to surrender", lit: "give out (in the end)" },
    ],
    nouns: [
      { de: "Aufgabe", g: "f", en: "task, exercise; giving up", p: "auf", lit: "what's given up to you" },
      { de: "Angabe", g: "f", en: "statement, detail; bragging", p: "an" },
      { de: "Abgabe", g: "f", en: "handing in; tax, levy", p: "ab" },
      { de: "Ausgabe", g: "f", en: "expense; edition, issue", p: "aus", lit: "giving out" },
      { de: "Eingabe", g: "f", en: "input", p: "ein" },
      { de: "Zugabe", g: "f", en: "encore; extra", p: "zu", lit: "giving more" },
      { de: "Umgebung", g: "f", en: "surroundings", p: "um", lit: "what's given around" },
      { de: "Vergebung", g: "f", en: "forgiveness", p: "ver" },
      { de: "Ergebnis", g: "n", en: "result", p: "er", lit: "what it gives in the end" },
    ],
  },
  {
    inf: "fallen", en: "to fall", er: "fällt", part: "gefallen", aux: "s", level: "A2",
    stem: "-fall", stemEn: "a fall, a case",
    verbs: [
      { p: "auf", en: "to stand out, to catch the eye (es fällt mir auf: I notice)", lit: "fall up (into view)" },
      { p: "ein", en: "to occur to (mir fällt ein: I think of)", lit: "fall in (to your head)" },
      { p: "aus", en: "to be cancelled; to fall out", lit: "fall out" },
      { p: "ge", en: "to please (es gefällt mir: I like it)", aux: "h" },
      { p: "um", en: "to fall over", sep: true },
      { p: "hin", en: "to fall down" },
      { p: "ab", en: "to fall off; to slope down" },
      { p: "zer", en: "to fall apart, to disintegrate" },
      { p: "ver", en: "to decay; to expire", lit: "fall away" },
      { p: "ent", en: "to be dropped; to slip your mind", lit: "fall away from" },
      { p: "über", en: "to attack, to raid", sep: false, aux: "h", lit: "fall over (someone)" },
    ],
    nouns: [
      { de: "Unfall", g: "m", en: "accident", p: "un", lit: "a bad fall" },
      { de: "Zufall", g: "m", en: "coincidence, chance", p: "zu", lit: "what falls to you" },
      { de: "Einfall", g: "m", en: "idea", p: "ein", lit: "what falls in (to your head)" },
      { de: "Ausfall", g: "m", en: "cancellation; failure, outage", p: "aus" },
      { de: "Abfall", g: "m", en: "rubbish, waste", p: "ab", lit: "what falls off" },
      { de: "Beifall", g: "m", en: "applause", p: "bei", lit: "falling in beside (in support)" },
      { de: "Überfall", g: "m", en: "attack, robbery", p: "über" },
      { de: "Vorfall", g: "m", en: "incident", p: "vor" },
      { de: "Anfall", g: "m", en: "fit, attack (of illness)", p: "an" },
      { de: "Zerfall", g: "m", en: "decay, disintegration", p: "zer" },
      { de: "Gefallen", g: "m", en: "favour", p: "ge" },
    ],
  },
  {
    inf: "schreiben", en: "to write", er: "schreibt", part: "geschrieben", aux: "h", level: "A1",
    stem: "-schrift", stemEn: "writing",
    verbs: [
      { p: "auf", en: "to write down" },
      { p: "ab", en: "to copy (cheat); to write off", lit: "write off (someone else)" },
      { p: "be", en: "to describe", lit: "write about" },
      { p: "unter", en: "to sign", sep: false, lit: "write under" },
      { p: "ver", en: "to prescribe; sich verschreiben: to make a typo", lit: "write wrong / write away" },
      { p: "vor", en: "to dictate, to lay down (rules)", lit: "write before" },
      { p: "an", en: "to write to (someone)" },
      { p: "mit", en: "to take notes", lit: "write along" },
      { p: "zu", en: "to attribute to" },
      { p: "um", en: "to rewrite", sep: true },
    ],
    nouns: [
      { de: "Unterschrift", g: "f", en: "signature", p: "unter", lit: "writing underneath" },
      { de: "Überschrift", g: "f", en: "heading, title", p: "über", lit: "writing over" },
      { de: "Vorschrift", g: "f", en: "rule, regulation", p: "vor", lit: "written beforehand" },
      { de: "Anschrift", g: "f", en: "address", p: "an", lit: "what's written on" },
      { de: "Aufschrift", g: "f", en: "label, inscription", p: "auf" },
      { de: "Abschrift", g: "f", en: "copy, transcript", p: "ab" },
      { de: "Zuschrift", g: "f", en: "letter (in reply), reader's letter", p: "zu" },
      { de: "Beschreibung", g: "f", en: "description", p: "be" },
    ],
  },
  {
    inf: "ziehen", en: "to pull; to move", er: "zieht", part: "gezogen", aux: "h", level: "A2",
    stem: "-zug", stemEn: "a pull, a move",
    verbs: [
      { p: "an", en: "to put on (clothes); to attract", lit: "pull on" },
      { p: "aus", en: "to take off (clothes); to move out", lit: "pull out" },
      { p: "um", en: "to move house; sich umziehen: to change clothes", sep: true, aux: "s" },
      { p: "ein", en: "to move in", aux: "s" },
      { p: "er", en: "to raise, to bring up (a child)", lit: "pull up" },
      { p: "be", en: "to put on (bed linen); to receive; sich beziehen auf: to refer to" },
      { p: "ver", en: "to pull (a face); to spoil (a child)", lit: "pull wrong" },
      { p: "ent", en: "to take away, to withdraw", lit: "pull away" },
      { p: "vor", en: "to prefer", lit: "pull ahead" },
      { p: "ab", en: "to subtract; to pull off" },
      { p: "zu", en: "to pull shut; to move to (a town)" },
      { p: "über", en: "to overdraw (an account)", sep: false },
    ],
    nouns: [
      { de: "Anzug", g: "m", en: "suit", p: "an", lit: "what you pull on" },
      { de: "Umzug", g: "m", en: "move (house); parade", p: "um" },
      { de: "Auszug", g: "m", en: "excerpt; statement (bank); moving out", p: "aus", lit: "what's pulled out" },
      { de: "Einzug", g: "m", en: "moving in; entry", p: "ein" },
      { de: "Bezug", g: "m", en: "cover; reference", p: "be" },
      { de: "Beziehung", g: "f", en: "relationship", p: "be" },
      { de: "Erziehung", g: "f", en: "upbringing, education", p: "er", lit: "pulling up" },
      { de: "Vorzug", g: "m", en: "preference; advantage", p: "vor" },
      { de: "Abzug", g: "m", en: "deduction; withdrawal (troops); print", p: "ab" },
      { de: "Entzug", g: "m", en: "withdrawal (from a drug)", p: "ent" },
    ],
  },
  {
    inf: "setzen", en: "to set, to put; to seat", er: "setzt", part: "gesetzt", aux: "h", level: "A2",
    stem: "-satz", stemEn: "a setting, a set",
    verbs: [
      { p: "über", en: "to translate", sep: false, lit: "set over (into another language)" },
      { p: "über", en: "to ferry across", sep: true, lit: "set over (the river)" },
      { p: "be", en: "to occupy" },
      { p: "er", en: "to replace" },
      { p: "ver", en: "to transfer; to move up (a year at school)", lit: "set elsewhere" },
      { p: "ab", en: "to drop off (someone); to take off (a hat)", lit: "set down" },
      { p: "auf", en: "to put on (glasses); to draft", lit: "set up" },
      { p: "ein", en: "to use, to deploy; to insert", lit: "set in" },
      { p: "voraus", en: "to presuppose, to require", lit: "set ahead" },
      { p: "fort", en: "to continue", lit: "set onward" },
      { p: "um", en: "to put into practice; to convert", sep: true },
      { p: "durch", en: "to push through, to enforce; sich durchsetzen: to prevail", sep: true },
      { p: "ent", en: "to horrify", lit: "set out of (your senses)" },
    ],
    nouns: [
      { de: "Ersatz", g: "m", en: "replacement, substitute", p: "er" },
      { de: "Einsatz", g: "m", en: "use, deployment; effort; stake", p: "ein" },
      { de: "Absatz", g: "m", en: "paragraph; heel; sales", p: "ab" },
      { de: "Aufsatz", g: "m", en: "essay", p: "auf", lit: "what's set up (on paper)" },
      { de: "Umsatz", g: "m", en: "turnover, revenue", p: "um" },
      { de: "Zusatz", g: "m", en: "addition, additive", p: "zu", lit: "what's set to it" },
      { de: "Gegensatz", g: "m", en: "opposite, contrast", p: "gegen", lit: "set against" },
      { de: "Vorsatz", g: "m", en: "resolution, intention", p: "vor", lit: "set before (yourself)" },
      { de: "Ansatz", g: "m", en: "approach; starting point", p: "an" },
      { de: "Übersetzung", g: "f", en: "translation", p: "über" },
      { de: "Fortsetzung", g: "f", en: "continuation, sequel", p: "fort" },
      { de: "Voraussetzung", g: "f", en: "requirement, prerequisite", p: "voraus" },
      { de: "Entsetzen", g: "n", en: "horror", p: "ent" },
    ],
  },
  {
    inf: "halten", en: "to hold; to stop", er: "hält", part: "gehalten", aux: "h", level: "A2",
    stem: "-halt", stemEn: "a hold",
    verbs: [
      { p: "an", en: "to stop (a vehicle); to last" },
      { p: "auf", en: "to hold up, to delay; sich aufhalten: to stay" },
      { p: "aus", en: "to endure, to put up with", lit: "hold out" },
      { p: "be", en: "to keep" },
      { p: "ent", en: "to contain" },
      { p: "er", en: "to receive; to preserve", lit: "hold (successfully)" },
      { p: "ver", en: "sich verhalten: to behave", sich: true },
      { p: "unter", en: "to entertain; sich unterhalten: to chat", sep: false },
      { p: "fest", en: "to hold on to, to hold tight" },
      { p: "zurück", en: "to hold back" },
      { p: "ein", en: "to keep to (a deadline, a rule)", lit: "hold in" },
      { p: "ab", en: "to hold (a meeting); to keep (someone) from", lit: "hold off" },
    ],
    nouns: [
      { de: "Inhalt", g: "m", en: "content, contents", p: "in", lit: "what's held in" },
      { de: "Aufenthalt", g: "m", en: "stay", p: "auf" },
      { de: "Unterhalt", g: "m", en: "maintenance; child support", p: "unter" },
      { de: "Unterhaltung", g: "f", en: "conversation; entertainment", p: "unter" },
      { de: "Verhalten", g: "n", en: "behaviour", p: "ver" },
      { de: "Vorbehalt", g: "m", en: "reservation, condition", p: "vor" },
      { de: "Zusammenhalt", g: "m", en: "cohesion, solidarity", p: "zusammen", lit: "holding together" },
      { de: "Anhalter", g: "m", en: "hitchhiker", p: "an", lit: "one who stops (cars)" },
      { de: "Gehalt", g: "n", en: "salary", p: "ge" },
    ],
  },
  {
    inf: "sehen", en: "to see", er: "sieht", part: "gesehen", aux: "h", level: "A1",
    stem: "-sicht", stemEn: "a view, sight",
    verbs: [
      { p: "aus", en: "to look, to appear (du siehst gut aus)", lit: "see out (to others)" },
      { p: "an", en: "to look at; sich etwas ansehen: to watch" },
      { p: "fern", en: "to watch TV", lit: "far-see" },
      { p: "zu", en: "to watch, to look on" },
      { p: "nach", en: "to check, to look up", lit: "see after" },
      { p: "vor", en: "to plan, to provide for", lit: "see ahead" },
      { p: "ein", en: "to realise, to accept", lit: "see in(to it)" },
      { p: "wieder", en: "to see again" },
      { p: "um", en: "sich umsehen: to look around", sep: true, sich: true },
      { p: "über", en: "to overlook, to miss", sep: false },
      { p: "ver", en: "sich versehen: to make a slip", lit: "see wrong" },
    ],
    nouns: [
      { de: "Aussicht", g: "f", en: "view; prospect", p: "aus", lit: "seeing out" },
      { de: "Ansicht", g: "f", en: "view, opinion", p: "an" },
      { de: "Absicht", g: "f", en: "intention", p: "ab" },
      { de: "Vorsicht", g: "f", en: "caution", p: "vor", lit: "looking ahead" },
      { de: "Rücksicht", g: "f", en: "consideration (for others)", p: "rück", lit: "looking back" },
      { de: "Übersicht", g: "f", en: "overview", p: "über", lit: "view over" },
      { de: "Einsicht", g: "f", en: "insight", p: "ein", lit: "seeing in" },
      { de: "Nachsicht", g: "f", en: "leniency", p: "nach" },
      { de: "Aussehen", g: "n", en: "appearance, looks", p: "aus" },
      { de: "Fernsehen", g: "n", en: "television", p: "fern" },
      { de: "Versehen", g: "n", en: "oversight, slip", p: "ver" },
    ],
  },
  {
    inf: "fahren", en: "to drive, to go (by vehicle)", er: "fährt", part: "gefahren", aux: "s", level: "A1",
    stem: "-fahrt", stemEn: "a trip, a ride",
    verbs: [
      { p: "ab", en: "to depart, to leave", lit: "drive off" },
      { p: "los", en: "to set off" },
      { p: "weg", en: "to drive away; to go away (on holiday)" },
      { p: "mit", en: "to ride along, to get a lift" },
      { p: "zurück", en: "to drive back" },
      { p: "ein", en: "to pull in (train)" },
      { p: "vorbei", en: "to drive past" },
      { p: "er", en: "to find out; to experience", aux: "h", lit: "travel through (to the end)" },
      { p: "ver", en: "sich verfahren: to get lost (driving)", aux: "h", sich: true, lit: "drive wrong" },
      { p: "über", en: "to run over", sep: false, aux: "h" },
      { p: "um", en: "to knock over (with a car)", sep: true, aux: "h" },
      { p: "um", en: "to drive around (an obstacle)", sep: false, aux: "h" },
    ],
    nouns: [
      { de: "Abfahrt", g: "f", en: "departure", p: "ab" },
      { de: "Einfahrt", g: "f", en: "driveway, way in", p: "ein" },
      { de: "Ausfahrt", g: "f", en: "exit (motorway)", p: "aus" },
      { de: "Rückfahrt", g: "f", en: "return trip", p: "rück" },
      { de: "Vorfahrt", g: "f", en: "right of way", p: "vor", lit: "driving first" },
      { de: "Durchfahrt", g: "f", en: "passage, way through", p: "durch" },
      { de: "Überfahrt", g: "f", en: "crossing (by boat)", p: "über" },
      { de: "Erfahrung", g: "f", en: "experience", p: "er" },
      { de: "Verfahren", g: "n", en: "procedure; legal case", p: "ver" },
      { de: "Vorfahr", g: "m", en: "ancestor", p: "vor", lit: "one who went before" },
    ],
  },
  {
    inf: "legen", en: "to lay, to put (flat)", er: "legt", part: "gelegt", aux: "h", level: "A2",
    stem: "-lage", stemEn: "a laying, a position",
    verbs: [
      { p: "hin", en: "to lay down; sich hinlegen: to lie down" },
      { p: "ab", en: "to take off (a coat); to take (an exam)", lit: "lay off" },
      { p: "an", en: "to put on; to invest; to set up" },
      { p: "auf", en: "to hang up (the phone)", lit: "lay on (the cradle)" },
      { p: "aus", en: "to interpret; to lay out" },
      { p: "be", en: "to prove; to sign up for (a course)" },
      { p: "ver", en: "to move, to postpone; to mislay; to publish", lit: "lay elsewhere" },
      { p: "über", en: "to think about, to consider", sep: false, lit: "lay over (in your mind)" },
      { p: "zer", en: "to take apart" },
      { p: "fest", en: "to fix, to determine" },
      { p: "vor", en: "to present, to submit", lit: "lay before (someone)" },
      { p: "wider", en: "to refute, to disprove" },
      { p: "zurück", en: "to put back; to cover (a distance); to save (money)" },
    ],
    nouns: [
      { de: "Anlage", g: "f", en: "facility; investment; attachment", p: "an" },
      { de: "Auflage", g: "f", en: "edition, print run; condition", p: "auf" },
      { de: "Vorlage", g: "f", en: "template; submission", p: "vor" },
      { de: "Unterlagen", g: "pl", en: "documents, paperwork", p: "unter", lit: "what's laid under" },
      { de: "Beilage", g: "f", en: "side dish; supplement", p: "bei", lit: "laid alongside" },
      { de: "Ablage", g: "f", en: "filing; shelf, tray", p: "ab" },
      { de: "Niederlage", g: "f", en: "defeat", p: "nieder", lit: "laid down" },
      { de: "Überlegung", g: "f", en: "consideration, thought", p: "über" },
      { de: "Beleg", g: "m", en: "receipt, proof", p: "be" },
      { de: "Verlag", g: "m", en: "publisher", p: "ver" },
    ],
  },
  {
    inf: "tragen", en: "to carry; to wear", er: "trägt", part: "getragen", aux: "h", level: "A2",
    stem: "-trag", stemEn: "a carrying",
    verbs: [
      { p: "auf", en: "to apply (cream); to assign, to commission" },
      { p: "bei", en: "to contribute", lit: "carry alongside" },
      { p: "ein", en: "to enter, to register", lit: "carry in (to a list)" },
      { p: "über", en: "to broadcast; to transfer", sep: false, lit: "carry over" },
      { p: "ver", en: "to tolerate; sich vertragen: to get along" },
      { p: "er", en: "to bear, to endure", lit: "carry (to the end)" },
      { p: "aus", en: "to deliver (newspapers); to hold (a contest)", lit: "carry out" },
      { p: "vor", en: "to present, to recite", lit: "carry before (people)" },
      { p: "be", en: "to amount to (der Preis beträgt …)" },
      { p: "an", en: "to propose, to apply for" },
    ],
    nouns: [
      { de: "Auftrag", g: "m", en: "order, assignment", p: "auf" },
      { de: "Beitrag", g: "m", en: "contribution; article; fee", p: "bei" },
      { de: "Eintrag", g: "m", en: "entry", p: "ein" },
      { de: "Vertrag", g: "m", en: "contract", p: "ver" },
      { de: "Ertrag", g: "m", en: "yield, revenue", p: "er" },
      { de: "Vortrag", g: "m", en: "talk, lecture", p: "vor" },
      { de: "Betrag", g: "m", en: "amount (of money)", p: "be" },
      { de: "Antrag", g: "m", en: "application; proposal", p: "an" },
      { de: "Nachtrag", g: "m", en: "addendum", p: "nach", lit: "carried after" },
      { de: "Übertragung", g: "f", en: "broadcast; transfer", p: "über" },
    ],
  },
  {
    inf: "schlagen", en: "to hit, to strike", er: "schlägt", part: "geschlagen", aux: "h", level: "A2",
    stem: "-schlag", stemEn: "a strike, a blow",
    verbs: [
      { p: "vor", en: "to suggest", lit: "strike before (someone)" },
      { p: "nach", en: "to look up (in a book)", lit: "strike after (the page)" },
      { p: "auf", en: "to open (a book); to serve (tennis)" },
      { p: "an", en: "to put up (a notice); to strike" },
      { p: "ab", en: "to turn down; to knock off" },
      { p: "aus", en: "to turn down; to kick out" },
      { p: "zu", en: "to slam; to strike (suddenly)" },
      { p: "er", en: "to strike dead", lit: "strike (to the end)" },
      { p: "zer", en: "to smash" },
      { p: "um", en: "to turn over; to change suddenly (weather)", sep: true, aux: "s" },
      { p: "unter", en: "to embezzle; to suppress (facts)", sep: false },
    ],
    nouns: [
      { de: "Vorschlag", g: "m", en: "suggestion", p: "vor" },
      { de: "Anschlag", g: "m", en: "attack; notice (posted)", p: "an" },
      { de: "Umschlag", g: "m", en: "envelope; cover", p: "um", lit: "what's folded around" },
      { de: "Zuschlag", g: "m", en: "surcharge; winning bid", p: "zu" },
      { de: "Aufschlag", g: "m", en: "serve (tennis); surcharge", p: "auf" },
      { de: "Ausschlag", g: "m", en: "rash; swing (of a needle)", p: "aus", lit: "what strikes out" },
      { de: "Abschlag", g: "m", en: "discount; instalment", p: "ab" },
      { de: "Nachschlag", g: "m", en: "second helping", p: "nach" },
      { de: "Rückschlag", g: "m", en: "setback", p: "rück", lit: "striking back" },
      { de: "Einschlag", g: "m", en: "impact", p: "ein" },
    ],
  },
  {
    inf: "machen", en: "to make, to do", er: "macht", part: "gemacht", aux: "h", level: "A1",
    stem: "-machung", stemEn: "a making",
    verbs: [
      { p: "auf", en: "to open" },
      { p: "zu", en: "to close", lit: "make to (shut)" },
      { p: "an", en: "to switch on; to chat up", lit: "make on" },
      { p: "aus", en: "to switch off; to agree on; to matter (macht nichts aus)", lit: "make out" },
      { p: "mit", en: "to join in", lit: "do along" },
      { p: "nach", en: "to copy, to imitate", lit: "make after" },
      { p: "ab", en: "to agree on; to take off" },
      { p: "weiter", en: "to carry on" },
      { p: "ver", en: "to leave (in a will)", lit: "make away" },
    ],
    nouns: [
      { de: "Abmachung", g: "f", en: "agreement, deal", p: "ab" },
      { de: "Aufmachung", g: "f", en: "presentation, get-up", p: "auf" },
    ],
  },
  {
    inf: "hören", en: "to hear, to listen", er: "hört", part: "gehört", aux: "h", level: "A1",
    stem: "-hör", stemEn: "hearing",
    verbs: [
      { p: "auf", en: "to stop", lit: "hear up (and quit)" },
      { p: "zu", en: "to listen (to someone)", lit: "hear towards" },
      { p: "ge", en: "to belong (to)" },
      { p: "an", en: "to listen to (music); sich anhören: to sound" },
      { p: "ab", en: "to bug, to wiretap" },
      { p: "weg", en: "to stop listening, to tune out" },
      { p: "hin", en: "to listen closely" },
      { p: "ver", en: "to interrogate; sich verhören: to mishear", lit: "hear wrong" },
      { p: "über", en: "to not hear, to ignore", sep: false, lit: "hear over" },
    ],
    nouns: [
      { de: "Gehör", g: "n", en: "hearing (the sense)", p: "ge" },
      { de: "Verhör", g: "n", en: "interrogation", p: "ver" },
      { de: "Zuhörer", g: "m", en: "listener", p: "zu" },
    ],
  },
  {
    inf: "suchen", en: "to search, to look for", er: "sucht", part: "gesucht", aux: "h", level: "A1",
    stem: "-such", stemEn: "a seeking",
    verbs: [
      { p: "be", en: "to visit", lit: "seek (someone) out" },
      { p: "ver", en: "to try", lit: "seek (to the end)" },
      { p: "unter", en: "to examine, to investigate", sep: false },
      { p: "aus", en: "to pick out, to choose", lit: "seek out" },
      { p: "auf", en: "to go and see (a doctor, a place)" },
      { p: "ab", en: "to search (an area)" },
      { p: "durch", en: "to search through", sep: false },
    ],
    nouns: [
      { de: "Besuch", g: "m", en: "visit; visitors", p: "be" },
      { de: "Besucher", g: "m", en: "visitor", p: "be" },
      { de: "Versuch", g: "m", en: "attempt; experiment", p: "ver" },
      { de: "Untersuchung", g: "f", en: "examination, investigation", p: "unter" },
      { de: "Durchsuchung", g: "f", en: "search (by police)", p: "durch" },
    ],
  },
  {
    inf: "kaufen", en: "to buy", er: "kauft", part: "gekauft", aux: "h", level: "A1",
    stem: "-kauf", stemEn: "a purchase",
    verbs: [
      { p: "ver", en: "to sell", lit: "buy away: the opposite direction" },
      { p: "ein", en: "to go shopping", lit: "buy in" },
      { p: "ab", en: "to buy from (someone); to believe (a story)" },
      { p: "zu", en: "to buy extra, to top up" },
    ],
    nouns: [
      { de: "Verkauf", g: "m", en: "sale", p: "ver" },
      { de: "Verkäufer", g: "m", en: "salesperson", p: "ver" },
      { de: "Einkauf", g: "m", en: "purchase; shopping", p: "ein" },
    ],
  },
];

export const rootByInf = new Map(ROOTS.map(r => [r.inf, r]));

// ── derived forms ────────────────────────────────────────────────────

/** Is this verb separable? Prefixes of type "both" say per verb. */
export function isSeparable(v) {
  const type = prefixById.get(v.p)?.type;
  if (type === "both") return Boolean(v.sep);
  return type === "sep";
}

/** Everything about one prefixed verb, worked out from its root. */
export function verbForms(root, v) {
  const sep = isSeparable(v);
  const lead = v.p + (v.mid ?? "");
  const inf = lead + root.inf;
  const bare = root.part.replace(/^ge/, "");
  const part = sep ? lead + root.part : lead + bare;
  const aux = v.aux ?? root.aux;
  const er = sep ? `${root.er} … ${v.p}` : lead + root.er;
  return {
    id: `pf:${root.inf}:${inf}${v.sep === false && root.verbs.some(o => o.p === v.p && o.sep === true) ? ":i" : ""}`,
    inf,
    sep,
    part,
    aux,
    perfekt: `${aux === "s" ? "ist" : "hat"} ${part}`,
    er,
    lead,
    say: v.sich ? `sich ${inf}` : inf,
  };
}

/** A noun's id, article and the split between prefix and root. */
export function nounForms(root, n) {
  const article = { m: "der", f: "die", n: "das", pl: "die" }[n.g];
  return {
    id: `pf:${root.inf}:${n.de}`,
    article,
    prefix: n.de.slice(0, n.p.length),
    rest: n.de.slice(n.p.length),
    say: `${article} ${n.de}`,
    label: n.g === "pl" ? `die ${n.de} (pl.)` : `${article} ${n.de}`,
  };
}

/** Every verb and noun that uses a prefix, across all roots. */
export function prefixUses(prefixId) {
  const verbs = [];
  const nouns = [];
  for (const root of ROOTS) {
    for (const v of root.verbs) if (v.p === prefixId) verbs.push({ root, v, f: verbForms(root, v) });
    for (const n of root.nouns) if (n.p === prefixId) nouns.push({ root, n, f: nounForms(root, n) });
  }
  return { verbs, nouns };
}
