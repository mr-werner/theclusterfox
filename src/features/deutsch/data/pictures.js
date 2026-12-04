// A picture for each word that has a clear one: the emoji shown on picture
// flashcards and in the tap-the-picture scenes. Words drawn into a scene
// (the parts of an airplane, the rooms of a house) get their picture from
// the scene instead; see scenes.js.

const LIST = `
Uhr 🕰️ · Wecker ⏰ · Armbanduhr ⌚ · Stunde ⏳ · Sekunde ⏱️ · Morgen 🌅 · Mittag ☀️ · Abend 🌇 · Nacht 🌙 · Mitternacht 🕛 · Kalender 📅 · Datum 📆
Januar ⛄ · Februar 🎭 · März 🌱 · April 🌦️ · Mai 🌷 · Juni 🍓 · Juli 🏊 · August 🏖️ · September 🍎 · Oktober 🎃 · November 🌫️ · Dezember 🎄
Frühling 🌷 · Sommer 🏖️ · Herbst 🍂 · Winter ⛄ · Geburtstag 🎂 · Weihnachten 🎄 · Ostern 🐣 · Silvester 🎆 · Party 🎉 · Fest 🎊
Haus 🏠 · Garten 🌳 · Tür 🚪 · Fenster 🪟 · Schlüssel 🔑 · Treppe 🪜 · Aufzug 🛗 · Briefkasten 📫 · Heizung ♨️
Tasse ☕ · Glas 🥛 · Teller 🍽️ · Gabel 🍴 · Messer 🔪 · Löffel 🥄 · Flasche 🍾 · Topf 🍲 · Pfanne 🍳 · Schüssel 🥣 · Mülleimer 🗑️ · Müll 🗑️ · Wasserkocher 🫖 · Toaster 🍞
Lampe 💡 · Sofa 🛋️ · Stuhl 🪑 · Bett 🛏️ · Fernseher 📺 · Bild 🖼️ · Pflanze 🪴 · Kerze 🕯️ · Spiegel 🪞 · Buch 📕
Dusche 🚿 · Badewanne 🛁 · Toilette 🚽 · Seife 🧼 · Zahnbürste 🪥 · Shampoo 🧴 · Toilettenpapier 🧻
Kopf 🙂 · Gesicht 😀 · Auge 👁️ · Ohr 👂 · Nase 👃 · Mund 👄 · Lippe 💋 · Zahn 🦷 · Zunge 👅 · Haar 💇 · Bart 🧔 · Hand ✋ · Finger ☝️ · Daumen 👍 · Fingernagel 💅 · Arm 💪 · Bein 🦵 · Fuß 🦶 · Körper 🧍
Herz 🫀 · Gehirn 🧠 · Lunge 🫁 · Knochen 🦴 · Muskel 💪 · Blut 🩸
Arzt 🧑‍⚕️ · Ärztin 👩‍⚕️ · Krankenpfleger 👨‍⚕️ · Patient 🤒 · Krankenhaus 🏥 · Apotheke 💊 · Krankenwagen 🚑 · Fieber 🤒 · Husten 😷 · Schnupfen 🤧 · Erkältung 🤧 · Tablette 💊 · Medikament 💊 · Spritze 💉 · Pflaster 🩹 · Thermometer 🌡️ · Unfall 🚨 · Schmerz 🤕 · Krankheit 🦠 · Termin 📅
Schule 🏫 · Lehrer 👨‍🏫 · Lehrerin 👩‍🏫 · Schüler 🧑‍🎓 · Schülerin 👩‍🎓 · Student 👨‍🎓 · Studentin 👩‍🎓 · Universität 🎓 · Abschluss 🎓
Heft 📓 · Papier 📄 · Zettel 🗒️ · Stift 🖊️ · Kuli 🖊️ · Bleistift ✏️ · Buntstift 🖍️ · Lineal 📏 · Geodreieck 📐 · Schere ✂️ · Schultasche 🎒 · Rucksack 🎒 · Landkarte 🗺️ · Wörterbuch 📖 · Taschenrechner 🧮
Mathe ➗ · Physik ⚛️ · Chemie 🧪 · Biologie 🧬 · Erdkunde 🌍 · Geschichte 🏺 · Kunst 🎨 · Musik 🎵 · Sport ⚽ · Zeugnis 📜 · Test 📝 · Prüfung 📝 · Hausaufgabe 📝 · Frage ❓ · Antwort 💬 · Fehler ❌ · Zahl 🔢
Büro 🏢 · Computer 🖥️ · Laptop 💻 · Tastatur ⌨️ · Maus 🐭 · Drucker 🖨️ · Telefon ☎️ · Handy 📱 · Ordner 📁 · Büroklammer 📎 · Kamera 📷 · Akku 🔋 · Ladekabel 🔌 · E-Mail 📧 · Nachricht 💬 · Internet 🌐 · Webseite 🌐 · App 📲 · Passwort 🔒 · Datei 📄
Pilot 👨‍✈️ · Pilotin 👩‍✈️ · Kopilot 🧑‍✈️ · Polizist 👮 · Feuerwehrmann 🧑‍🚒 · Koch 👨‍🍳 · Köchin 👩‍🍳 · Kellner 🤵 · Kellnerin 💁 · Verkäufer 🧑‍💼 · Friseur 💇 · Mechaniker 🧑‍🔧 · Handwerker 🛠️ · Bauarbeiter 👷 · Bauer 🧑‍🌾 · Programmierer 🧑‍💻 · Anwalt ⚖️ · Architekt 📐 · Journalist 📰 · Chef 👔
Arbeit 💼 · Job 💼 · Firma 🏢 · Fabrik 🏭 · Gehalt 💶 · Vertrag 📝 · Bewerbung 📨 · Feierabend 🍻 · Urlaub 🌴 · Besprechung 🗣️ · Idee 💡 · Ziel 🎯 · Erfolg 🏆 · Problem ⚠️ · Projekt 📊
Werkzeug 🛠️ · Werkzeugkasten 🧰 · Hammer 🔨 · Schraubenzieher 🪛 · Schraubenschlüssel 🔧 · Säge 🪚 · Leiter 🪜 · Schraube 🔩 · Schraubenmutter 🔩 · Haken 🪝 · Kette ⛓️ · Magnet 🧲 · Batterie 🔋 · Stecker 🔌 · Kabel 🔌 · Schraubstock 🗜️
Maschine 🏭 · Zahnrad ⚙️ · Feder 🪶 · Rohr 🚰 · Schalter 🎚️ · Sensor 📡
Holz 🪵 · Stein 🪨 · Glas 🥛 · Strom ⚡ · Temperatur 🌡️ · Gewicht ⚖️ · Zeichnung 📐 · Kraft 💪 · Geschwindigkeit 🚀 · Qualität ✅ · Berechnung 🧮
Flugzeug ✈️ · Flug 🛫 · Abflug 🛫 · Start 🛫 · Ankunft 🛬 · Landung 🛬 · Flughafen 🛫 · Passagier 🧍 · Flugbegleiter 💁 · Bordkarte 🎫 · Sitz 💺 · Koffer 🧳 · Gepäck 🧳 · Pass 🛂 · Treibstoff ⛽ · Kopfhörer 🎧 · Checkliste 📋 · Kompass 🧭 · Funkgerät 📻 · Funk 📻 · Propeller 🌀 · Sicht 🌫️
Kohle 💸 · Kumpel 🤝 · Klamotten 👕 · Glotze 📺 · Karre 🚗 · Bude 🏚️ · Kneipe 🍻 · Kater 🤕 · Quatsch 🤪 · Zoff 💢 · Kippe 🚬 · Bulle 👮
Berg ⛰️ · Wald 🌲 · Meer 🌊 · Strand 🏖️ · Insel 🏝️ · Wüste 🏜️ · Wasserfall 💧 · Brücke 🌉 · Himmel 🌤️ · Natur 🌿 · Welt 🌍 · Erde 🌍 · Planet 🪐 · Vulkan 🌋 · Feuer 🔥 · Wasser 💧 · Luft 💨 · Umwelt ♻️ · Klima 🌡️
Baum 🌳 · Tanne 🌲 · Blume 🌸 · Rose 🌹 · Sonnenblume 🌻 · Gras 🌿 · Blatt 🍃 · Pilz 🍄 · Wurzel 🫚
Sonne ☀️ · Mond 🌙 · Stern ⭐ · Wolke ☁️ · Regen 🌧️ · Schnee ❄️ · Wind 💨 · Sturm 🌪️ · Gewitter ⛈️ · Blitz ⚡ · Donner 🌩️ · Nebel 🌫️ · Hagel 🧊 · Regenbogen 🌈 · Frost 🥶 · Glatteis ⛸️ · Eis 🧊 · Hitze 🥵 · Regenschirm ☂️ · Wetter 🌦️
Tier 🐾 · Haustier 🐕 · Hund 🐶 · Katze 🐱 · Hamster 🐹 · Kaninchen 🐰 · Hase 🐇 · Maus 🐭 · Vogel 🐦 · Fisch 🐟 · Pferd 🐴 · Esel 🫏 · Kuh 🐄 · Schwein 🐖 · Schaf 🐑 · Ziege 🐐 · Huhn 🐔 · Hahn 🐓 · Ente 🦆 · Gans 🪿 · Bauernhof 🚜 · Stall 🛖 · Meerschweinchen 🐹
Löwe 🦁 · Tiger 🐯 · Elefant 🐘 · Giraffe 🦒 · Zebra 🦓 · Affe 🐒 · Bär 🐻 · Wolf 🐺 · Fuchs 🦊 · Hirsch 🦌 · Eichhörnchen 🐿️ · Igel 🦔 · Eule 🦉 · Adler 🦅 · Schlange 🐍 · Krokodil 🐊 · Frosch 🐸 · Wal 🐋 · Delfin 🐬 · Hai 🦈 · Pinguin 🐧
Biene 🐝 · Ameise 🐜 · Fliege 🪰 · Mücke 🦟 · Schmetterling 🦋 · Käfer 🪲 · Marienkäfer 🐞 · Spinne 🕷️ · Schnecke 🐌 · Wurm 🪱
Gemüse 🥦 · Apfel 🍎 · Birne 🍐 · Banane 🍌 · Orange 🍊 · Zitrone 🍋 · Erdbeere 🍓 · Kirsche 🍒 · Traube 🍇 · Ananas 🍍 · Kartoffel 🥔 · Tomate 🍅 · Gurke 🥒 · Karotte 🥕 · Paprika 🫑 · Zwiebel 🧅 · Knoblauch 🧄 · Salat 🥗
Frühstück 🥐 · Mittagessen 🍝 · Abendessen 🍽️ · Essen 🍽️ · Brot 🍞 · Brötchen 🥖 · Brezel 🥨 · Butter 🧈 · Marmelade 🍯 · Honig 🍯 · Käse 🧀 · Wurst 🌭 · Ei 🥚 · Müsli 🥣 · Fleisch 🥩 · Hähnchen 🍗 · Rindfleisch 🥩 · Suppe 🍜 · Nudel 🍝 · Reis 🍚 · Pizza 🍕 · Pommes 🍟 · Kuchen 🍰 · Schokolade 🍫 · Salz 🧂 · Zucker 🍬 · Mehl 🌾
Getränk 🥤 · Kaffee ☕ · Tee 🍵 · Milch 🥛 · Saft 🧃 · Bier 🍺 · Wein 🍷 · Restaurant 🍽️ · Café ☕ · Speisekarte 📜 · Rechnung 🧾 · Trinkgeld 🪙
Hemd 👔 · T-Shirt 👕 · Bluse 👚 · Pullover 🧶 · Jacke 🧥 · Anzug 🕴️ · Hose 👖 · Kleid 👗 · Schlafanzug 🛌 · Socke 🧦 · Schuh 👞 · Turnschuh 👟 · Stiefel 🥾 · Mütze 🧢 · Hut 🎩 · Schal 🧣 · Handschuh 🧤 · Gürtel 🪢 · Brille 👓 · Ring 💍 · Tasche 👜
Stadt 🏙️ · Dorf 🏘️ · Straße 🛣️ · Park 🏞️ · Kirche ⛪ · Rathaus 🏛️ · Bank 🏦 · Post 🏤 · Polizei 🚓 · Supermarkt 🛒 · Bäckerei 🥐 · Markt 🧺 · Geschäft 🏬 · Laden 🏪 · Kino 🎬 · Theater 🎭 · Museum 🖼️ · Bibliothek 📚 · Schwimmbad 🏊 · Stadion 🏟️ · Hotel 🏨 · Ampel 🚦 · Turm 🗼 · Gebäude 🏢 · Kreuzung 🚸 · Zentrum 🏙️ · Hauptstadt 🏛️
Auto 🚗 · Fahrrad 🚲 · Bus 🚌 · Straßenbahn 🚋 · U-Bahn 🚇 · Zug 🚆 · Taxi 🚕 · Schiff 🚢 · Haltestelle 🚏 · Bahnhof 🚉 · Hafen ⚓ · Fahrkarte 🎟️ · Ticket 🎟️ · Verspätung ⏰ · Reise 🧳 · Ferien 🏖️ · Ausflug 🚶 · Tourist 📸 · Ausweis 🪪 · Grenze 🛂
Familie 👨‍👩‍👧 · Eltern 👫 · Vater 👨 · Mutter 👩 · Kind 🧒 · Sohn 👦 · Tochter 👧 · Baby 👶 · Oma 👵 · Opa 👴 · Großmutter 👵 · Großvater 👴 · Junge 👦 · Mädchen 👧 · Mann 👨 · Frau 👩 · Leute 👥 · Mensch 🧑 · Freund 🧑‍🤝‍🧑 · Freundin 👭 · Ehemann 🤵 · Ehefrau 👰 · Held 🦸 · Gast 🛎️ · Name 🏷️ · Adresse 🏠 · Nummer #️⃣
Freude 😄 · Glück 🍀 · Liebe ❤️ · Spaß 😆 · Hoffnung 🌅 · Mut 🦁 · Ruhe 😌 · Angst 😨 · Sorge 😟 · Wut 😡 · Stress 😫 · Gefühl 💭 · Leben 🌱 · Tod 🪦
Geschenk 🎁 · Geld 💶 · Euro 💶 · Brief ✉️ · Karte 💳 · Zeitung 📰 · Zeitschrift 📰 · Foto 📷 · Ball ⚽ · Spiel 🎲 · Hobby 🎨 · Lied 🎶 · Film 🎬 · Konzert 🎤 · Einladung 💌 · Farbe 🎨 · Preis 🏷️ · Hilfe 🆘 · Zeichen 🚸
Wahl 🗳️ · Gesetz 📜 · Recht ⚖️ · Gerechtigkeit ⚖️ · Freiheit 🕊️ · Politik 🏛️ · Regierung 🏛️ · Wissenschaft 🔬 · Forschung 🔬 · Religion 🛐 · Kultur 🎭 · Ausstellung 🖼️ · Sicherheit 🛡️ · Wirtschaft 📈 · Präsident 🎙️ · Meinung 💭 · Wissen 🧠 · Entwicklung 📈
w:sonnig ☀️ · w:bewölkt ☁️ · w:regnerisch 🌧️ · w:windig 💨 · w:neblig 🌫️ · w:Es regnet. 🌧️ · w:Es schneit. 🌨️ · w:Die Sonne scheint. 🌞 · w:Es blitzt und donnert. ⛈️ · w:glatt ⛸️
w:kalt 🥶 · w:warm 🙂 · w:heiß 🥵 · w:kühl 🌬️ · w:schwül 😓 · w:Mir ist kalt. 🥶 · w:glücklich 😊 · w:traurig 😢 · w:müde 😴 · w:wütend 😠 · w:nervös 😬 · w:überrascht 😲 · w:gestresst 😫
w:krank 🤒 · w:gesund 💪 · w:Gute Besserung! 💐 · w:Gesundheit! 🤧 · w:Prost! 🍻 · w:Guten Appetit! 🍽️ · w:lecker 😋 · w:satt 😌 · w:Frohe Weihnachten! 🎄 · w:Frohe Ostern! 🐣 · w:Alles Gute zum Geburtstag! 🎂 · w:Guten Rutsch! 🎆
w:Moin! 👋 · w:Servus! 👋 · w:Grüß Gott! 👋 · w:Tschüss! 👋 · w:Na? 🙃 · w:Alter! 😮 · w:Keine Ahnung. 🤷 · w:Das ist mir egal. 🤷 · w:Kein Bock. 🙄 · w:Halt die Klappe! 🤐 · w:Schwein haben 🐷 · w:Ich drück dir die Daumen. 🤞 · w:Tomaten auf den Augen haben 🍅 · w:Da steppt der Bär. 🐻 · w:Das ist mir Wurst. 🌭 · w:die Nase voll haben 👃 · w:Ich verstehe nur Bahnhof. 🚉 · w:Das ist nicht mein Bier. 🍺 · w:auf den Keks gehen 🍪 · w:jemandem auf den Wecker gehen ⏰ · w:Ich glaub, mein Schwein pfeift! 🐖 · w:pleite 💸 · w:chillen 😎 · w:zocken 🎮 · w:pennen 😴 · w:Krass! 🤯 · w:Läuft bei dir! 🏃
w:fliegen ✈️ · w:landen 🛬 · w:starten 🛫 · w:Bitte anschnallen! 💺 · w:schwimmen 🏊 · w:wandern 🥾 · w:schlafen 😴 · w:kochen 🍳 · w:duschen 🚿 · w:lesen 📖 · w:schreiben ✍️ · w:malen 🎨 · w:messen 📏 · w:bohren 🪛 · w:sägen 🪚 · w:fahren 🚗 · w:reisen 🧳
`;

export const PICTURES = Object.fromEntries(
  LIST.trim()
    .split(/\n|·/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => {
      const i = s.lastIndexOf(" ");
      return [s.slice(0, i).trim(), s.slice(i + 1).trim()];
    }),
);
