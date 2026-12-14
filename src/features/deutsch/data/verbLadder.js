// Sentences for the three-step verb practice (Satzleiter) on path units.
// You see the English and build the German in three steps:
//   1. fill the verb gaps from a word bank
//   2. type the verbs into the gaps yourself
//   3. write the whole sentence
//
// One line per sentence: English | German, with the verb gaps in [brackets]
// [| other correct sentences, separated by ";;"]. DeutschFuchs's own.

const LADDERS = {
  "a1-perfekt": `
I ate pizza yesterday. | Ich [habe] gestern Pizza [gegessen]. | Gestern habe ich Pizza gegessen.
We flew to Rome. | Wir [sind] nach Rom [geflogen].
She stayed at home. | Sie [ist] zu Hause [geblieben].
What did you do on the weekend? | Was [hast] du am Wochenende [gemacht]?
I slept for a long time. | Ich [habe] lange [geschlafen].
Did you sleep well? | [Hast] du gut [geschlafen]?
He bought a new car. | Er [hat] ein neues Auto [gekauft].
They went to the cinema. | Sie [sind] ins Kino [gegangen].
I got up at seven. | Ich [bin] um sieben Uhr [aufgestanden]. | Um sieben Uhr bin ich aufgestanden.
We went shopping. | Wir [haben] [eingekauft].
She studied medicine. | Sie [hat] Medizin [studiert].
I forgot it. | Ich [habe] es [vergessen].
Have you read the book? | [Hast] du das Buch [gelesen]?
He came home late. | Er [ist] spät nach Hause [gekommen].
I worked all day. | Ich [habe] den ganzen Tag [gearbeitet]. | Den ganzen Tag habe ich gearbeitet.
We drank coffee. | Wir [haben] Kaffee [getrunken].
She wrote me a letter. | Sie [hat] mir einen Brief [geschrieben].
Did you all watch TV? | [Habt] ihr [ferngesehen]?
I called my mother. | Ich [habe] meine Mutter [angerufen].
He drove to Berlin. | Er [ist] nach Berlin [gefahren].
We played football. | Wir [haben] Fußball [gespielt].
I didn't understand that. | Ich [habe] das nicht [verstanden]. | Das habe ich nicht verstanden.
Where did you live? | Wo [hast] du [gewohnt]?
She swam in the lake. | Sie [ist] im See [geschwommen].
I saw the film. | Ich [habe] den Film [gesehen].
They helped me. | Sie [haben] mir [geholfen].
I was in Vienna. | Ich [bin] in Wien [gewesen].
Did you (formal) find the hotel? | [Haben] Sie das Hotel [gefunden]?
`,
  "a1-modal": `
I can cook well. | Ich [kann] gut [kochen].
He wants to go home. | Er [will] nach Hause [gehen].
We have to work today. | Wir [müssen] heute [arbeiten]. | Heute müssen wir arbeiten.
May I smoke here? | [Darf] ich hier [rauchen]?
Can you help me? | [Kannst] du mir [helfen]?
I have to go now. | Ich [muss] jetzt [gehen]. | Jetzt muss ich gehen.
Do you want to come along? | [Willst] du [mitkommen]?
You're supposed to drink more water. | Du [sollst] mehr Wasser [trinken].
I would like to drink a coffee. | Ich [möchte] einen Kaffee [trinken].
She can't come today. | Sie [kann] heute nicht [kommen]. | Heute kann sie nicht kommen.
We want to buy a car. | Wir [wollen] ein Auto [kaufen].
You (formal) must not park here. | Sie [dürfen] hier nicht [parken]. | Hier dürfen Sie nicht parken.
You don't have to come. | Du [musst] nicht [kommen].
Can you all speak German? | [Könnt] ihr Deutsch [sprechen]?
The children are allowed to play. | Die Kinder [dürfen] [spielen].
I have to get up early tomorrow. | Ich [muss] morgen früh [aufstehen]. | Morgen muss ich früh aufstehen.
He likes fish. | Er [mag] Fisch.
What am I supposed to do? | Was [soll] ich [machen]?
Do you all want to watch TV? | [Wollt] ihr [fernsehen]?
My sister can swim. | Meine Schwester [kann] [schwimmen].
They have to wait. | Sie [müssen] [warten].
I want to learn German. | Ich [will] Deutsch [lernen].
May we ask something? | [Dürfen] wir etwas [fragen]?
Would you like to dance? | [Möchtest] du [tanzen]?
I can't find my key. | Ich [kann] meinen Schlüssel nicht [finden].
You all are supposed to listen. | Ihr [sollt] [zuhören].
Do you like cats? | [Magst] du Katzen?
She has to read the book. | Sie [muss] das Buch [lesen].
`,
};

/** Splits "Ich [habe] Pizza [gegessen]." into its plain sentence and gaps. */
export function parseGapped(gapped) {
  const parts = [];
  const re = /\[([^\]]+)\]/g;
  let last = 0;
  let m;
  while ((m = re.exec(gapped))) {
    if (m.index > last) parts.push({ text: gapped.slice(last, m.index) });
    parts.push({ gap: m[1], i: parts.filter(x => x.gap).length });
    last = re.lastIndex;
  }
  if (last < gapped.length) parts.push({ text: gapped.slice(last) });
  return { parts, de: gapped.replace(/\[|\]/g, ""), gaps: parts.filter(p => p.gap).map(p => p.gap) };
}

export const LADDER_SENTENCES = Object.entries(LADDERS).flatMap(([unitId, block]) =>
  block
    .trim()
    .split("\n")
    .map((line, i) => {
      const [en, gapped, alts = ""] = line.split("|").map(s => s.trim());
      return { id: `${unitId}:${i}`, unitId, en, ...parseGapped(gapped), alts: alts ? alts.split(";;").map(s => s.trim()) : [] };
    }),
);

/** The units that have a Satzleiter. */
export const LADDER_UNITS = Object.keys(LADDERS);
export const ladderFor = unitId => LADDER_SENTENCES.filter(s => s.unitId === unitId);
