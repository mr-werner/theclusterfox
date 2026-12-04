// DeutschFuchs's word list: German nouns with their gender, plural and
// meaning, sorted into CEFR levels and topics.
//
// One line per noun: German | gender | plural | English | level | kind | topic
//   gender  m, f, n, pl (plural only), or mw for a weak masculine noun
//           ("n-Deklination"), which takes -n/-en in every case but the
//           nominative singular. A weak noun's line ends with that form,
//           and with its genitive when that differs (des Namens).
//   plural  "-" when the noun has no everyday plural (Milch, Wetter).
//   kind    what sort of thing it is, so the case drills only build
//           sentences that make sense: p person, a animal, t thing,
//           l place, f food or drink, b body part, e event or stretch of
//           time, x idea or anything else.
//
// A few nouns break the usual genitive rule; GEN_OVERRIDES lists them.

const RAW = `
Mann|m|Männer|man|A1|p|people
Frau|f|Frauen|woman; wife; Mrs.|A1|p|people
Kind|n|Kinder|child|A1|p|family
Junge|mw|Jungen|boy|A1|p|people|Jungen
Mädchen|n|Mädchen|girl|A1|p|people
Vater|m|Väter|father|A1|p|family
Mutter|f|Mütter|mother|A1|p|family
Bruder|m|Brüder|brother|A1|p|family
Schwester|f|Schwestern|sister|A1|p|family
Sohn|m|Söhne|son|A1|p|family
Tochter|f|Töchter|daughter|A1|p|family
Eltern|pl|Eltern|parents|A1|p|family
Geschwister|pl|Geschwister|siblings|A1|p|family
Oma|f|Omas|grandma|A1|p|family
Opa|m|Opas|grandpa|A1|p|family
Großmutter|f|Großmütter|grandmother|A1|p|family
Großvater|m|Großväter|grandfather|A1|p|family
Baby|n|Babys|baby|A1|p|family
Onkel|m|Onkel|uncle|A2|p|family
Tante|f|Tanten|aunt|A2|p|family
Cousin|m|Cousins|cousin (male)|A2|p|family
Cousine|f|Cousinen|cousin (female)|A2|p|family
Enkel|m|Enkel|grandson|A2|p|family
Ehemann|m|Ehemänner|husband|A2|p|family
Ehefrau|f|Ehefrauen|wife|A2|p|family
Neffe|mw|Neffen|nephew|B1|p|family|Neffen
Nichte|f|Nichten|niece|B1|p|family
Freund|m|Freunde|friend; boyfriend|A1|p|people
Freundin|f|Freundinnen|friend; girlfriend|A1|p|people
Leute|pl|Leute|people|A1|p|people
Person|f|Personen|person|A1|p|people
Herr|mw|Herren|gentleman; Mr.|A1|p|people|Herrn
Name|mw|Namen|name|A1|x|people|Namen|Namens
Adresse|f|Adressen|address|A1|x|people
Nummer|f|Nummern|number|A1|x|people
Dame|f|Damen|lady|A2|p|people
Nachbar|mw|Nachbarn|neighbor|A2|p|people|Nachbarn
Nachbarin|f|Nachbarinnen|neighbor (female)|A2|p|people
Gast|m|Gäste|guest|A2|p|people
Partner|m|Partner|partner|A2|p|people
Mensch|mw|Menschen|human being|A2|p|people|Menschen
Held|mw|Helden|hero|B2|p|people|Helden
Lehrer|m|Lehrer|teacher (male)|A1|p|school
Lehrerin|f|Lehrerinnen|teacher (female)|A1|p|school
Student|mw|Studenten|student (male)|A1|p|school|Studenten
Studentin|f|Studentinnen|student (female)|A1|p|school
Schüler|m|Schüler|pupil|A1|p|school
Arzt|m|Ärzte|doctor (male)|A1|p|health
Ärztin|f|Ärztinnen|doctor (female)|A1|p|health
Kellner|m|Kellner|waiter|A1|p|food
Kellnerin|f|Kellnerinnen|waitress|A1|p|food
Kollege|mw|Kollegen|colleague|A2|p|work|Kollegen
Kollegin|f|Kolleginnen|colleague (female)|A2|p|work
Chef|m|Chefs|boss|A2|p|work
Chefin|f|Chefinnen|boss (female)|A2|p|work
Kunde|mw|Kunden|customer|A2|p|work|Kunden
Verkäufer|m|Verkäufer|salesperson|A2|p|work
Polizist|mw|Polizisten|police officer|A2|p|work|Polizisten
Tourist|mw|Touristen|tourist|A2|p|travel|Touristen
Mitarbeiter|m|Mitarbeiter|employee|B1|p|work
Journalist|mw|Journalisten|journalist|B1|p|work|Journalisten
Architekt|mw|Architekten|architect|B1|p|work|Architekten
Bauer|mw|Bauern|farmer|B1|p|work|Bauern
Patient|mw|Patienten|patient|B1|p|health|Patienten
Experte|mw|Experten|expert|B2|p|work|Experten
Bürger|m|Bürger|citizen|B1|p|society
Präsident|mw|Präsidenten|president|B1|p|society|Präsidenten
Mitglied|n|Mitglieder|member|B1|p|society
Vermieter|m|Vermieter|landlord|B1|p|home
Mieter|m|Mieter|tenant|B1|p|home
Hund|m|Hunde|dog|A1|a|animals
Katze|f|Katzen|cat|A1|a|animals
Pferd|n|Pferde|horse|A1|a|animals
Vogel|m|Vögel|bird|A1|a|animals
Fisch|m|Fische|fish|A1|a|animals
Maus|f|Mäuse|mouse|A1|a|animals
Tier|n|Tiere|animal|A1|a|animals
Kuh|f|Kühe|cow|A2|a|animals
Schwein|n|Schweine|pig|A2|a|animals
Schaf|n|Schafe|sheep|A2|a|animals
Huhn|n|Hühner|chicken|A2|a|animals
Ente|f|Enten|duck|A2|a|animals
Fuchs|m|Füchse|fox|A2|a|animals
Löwe|mw|Löwen|lion|A2|a|animals|Löwen
Affe|mw|Affen|monkey|A2|a|animals|Affen
Bär|mw|Bären|bear|A2|a|animals|Bären
Elefant|mw|Elefanten|elephant|A2|a|animals|Elefanten
Hase|mw|Hasen|hare; bunny|A2|a|animals|Hasen
Schlange|f|Schlangen|snake; line (queue)|A2|a|animals
Biene|f|Bienen|bee|B1|a|animals
Wolf|m|Wölfe|wolf|B1|a|animals
Spinne|f|Spinnen|spider|B1|a|animals
Insekt|n|Insekten|insect|B1|a|animals
Frosch|m|Frösche|frog|B1|a|animals
Brot|n|Brote|bread|A1|f|food
Brötchen|n|Brötchen|bread roll|A1|f|food
Apfel|m|Äpfel|apple|A1|f|food
Banane|f|Bananen|banana|A1|f|food
Orange|f|Orangen|orange|A1|f|food
Kaffee|m|Kaffees|coffee|A1|f|food
Tee|m|Tees|tea|A1|f|food
Wasser|n|-|water|A1|f|food
Milch|f|-|milk|A1|f|food
Bier|n|Biere|beer|A1|f|food
Wein|m|Weine|wine|A1|f|food
Saft|m|Säfte|juice|A1|f|food
Käse|m|Käse|cheese|A1|f|food
Wurst|f|Würste|sausage|A1|f|food
Fleisch|n|-|meat|A1|f|food
Ei|n|Eier|egg|A1|f|food
Kuchen|m|Kuchen|cake|A1|f|food
Suppe|f|Suppen|soup|A1|f|food
Salat|m|Salate|salad; lettuce|A1|f|food
Kartoffel|f|Kartoffeln|potato|A1|f|food
Tomate|f|Tomaten|tomato|A1|f|food
Reis|m|-|rice|A1|f|food
Nudel|f|Nudeln|noodle|A1|f|food
Butter|f|-|butter|A1|f|food
Zucker|m|-|sugar|A1|f|food
Obst|n|-|fruit|A1|f|food
Gemüse|n|-|vegetables|A1|f|food
Frühstück|n|Frühstücke|breakfast|A1|f|food
Mittagessen|n|Mittagessen|lunch|A1|f|food
Abendessen|n|Abendessen|dinner|A1|f|food
Essen|n|Essen|food; meal|A1|f|food
Getränk|n|Getränke|drink|A1|f|food
Schokolade|f|Schokoladen|chocolate|A1|f|food
Eis|n|-|ice cream; ice|A1|f|food
Pizza|f|Pizzen|pizza|A1|f|food
Zwiebel|f|Zwiebeln|onion|A2|f|food
Zitrone|f|Zitronen|lemon|A2|f|food
Erdbeere|f|Erdbeeren|strawberry|A2|f|food
Salz|n|-|salt|A2|f|food
Pfeffer|m|-|pepper|A2|f|food
Honig|m|-|honey|A2|f|food
Marmelade|f|Marmeladen|jam|A2|f|food
Hähnchen|n|Hähnchen|chicken (to eat)|A2|f|food
Rindfleisch|n|-|beef|A2|f|food
Knoblauch|m|-|garlic|B1|f|food
Senf|m|-|mustard|B1|f|food
Mehl|n|-|flour|B1|f|food
Haus|n|Häuser|house|A1|l|home
Wohnung|f|Wohnungen|apartment|A1|l|home
Zimmer|n|Zimmer|room|A1|l|home
Küche|f|Küchen|kitchen|A1|l|home
Bad|n|Bäder|bathroom|A1|l|home
Schlafzimmer|n|Schlafzimmer|bedroom|A1|l|home
Wohnzimmer|n|Wohnzimmer|living room|A1|l|home
Garten|m|Gärten|garden; yard|A1|l|home
Balkon|m|Balkone|balcony|A2|l|home
Keller|m|Keller|basement|A2|l|home
Eingang|m|Eingänge|entrance|A2|l|home
Ausgang|m|Ausgänge|exit|A2|l|home
Tisch|m|Tische|table|A1|t|home
Stuhl|m|Stühle|chair|A1|t|home
Bett|n|Betten|bed|A1|t|home
Sofa|n|Sofas|sofa|A1|t|home
Schrank|m|Schränke|cupboard; wardrobe|A1|t|home
Lampe|f|Lampen|lamp|A1|t|home
Tür|f|Türen|door|A1|t|home
Fenster|n|Fenster|window|A1|t|home
Schlüssel|m|Schlüssel|key|A1|t|home
Tasse|f|Tassen|cup|A1|t|home
Glas|n|Gläser|glass|A1|t|home
Teller|m|Teller|plate|A1|t|home
Gabel|f|Gabeln|fork|A1|t|home
Messer|n|Messer|knife|A1|t|home
Löffel|m|Löffel|spoon|A1|t|home
Flasche|f|Flaschen|bottle|A1|t|home
Bild|n|Bilder|picture|A1|t|home
Wand|f|Wände|wall|A2|t|home
Boden|m|Böden|floor; ground|A2|t|home
Decke|f|Decken|ceiling; blanket|A2|t|home
Teppich|m|Teppiche|rug|A2|t|home
Spiegel|m|Spiegel|mirror|A2|t|home
Regal|n|Regale|shelf|A2|t|home
Kühlschrank|m|Kühlschränke|fridge|A2|t|home
Herd|m|Herde|stove|A2|t|home
Dusche|f|Duschen|shower|A2|t|home
Treppe|f|Treppen|stairs|A2|t|home
Kissen|n|Kissen|pillow|A2|t|home
Handtuch|n|Handtücher|towel|A2|t|home
Kerze|f|Kerzen|candle|A2|t|home
Aufzug|m|Aufzüge|elevator|A2|t|home
Dach|n|Dächer|roof|A2|t|home
Müll|m|-|trash|A2|t|home
Miete|f|Mieten|rent|A2|x|home
Heizung|f|Heizungen|heating|B1|t|home
Tasche|f|Taschen|bag|A1|t|things
Geld|n|-|money|A1|t|things
Brief|m|Briefe|letter|A1|t|things
Karte|f|Karten|card; map; ticket|A1|t|things
Geschenk|n|Geschenke|gift|A1|t|things
Ball|m|Bälle|ball|A1|t|things
Farbe|f|Farben|color|A1|x|things
Musik|f|-|music|A1|x|things
Lied|n|Lieder|song|A1|t|things
Film|m|Filme|movie|A1|t|things
Spiel|n|Spiele|game|A1|e|things
Sport|m|-|sport; exercise|A1|x|things
Hobby|n|Hobbys|hobby|A1|x|things
Foto|n|Fotos|photo|A1|t|things
Preis|m|Preise|price; prize|A1|x|things
Euro|m|Euros|euro|A1|x|things
Zeitung|f|Zeitungen|newspaper|A1|t|things
Hilfe|f|-|help|A1|x|things
Seite|f|Seiten|side; page|A1|x|things
Rechnung|f|Rechnungen|bill; invoice|A2|t|things
Ding|n|Dinge|thing|A2|t|things
Sache|f|Sachen|thing; matter|A2|t|things
Teil|m|Teile|part|A2|x|things
Mitte|f|-|middle|A2|x|things
Zeitschrift|f|Zeitschriften|magazine|A2|t|things
Konzert|n|Konzerte|concert|A2|e|things
Einladung|f|Einladungen|invitation|A2|t|things
Schere|f|Scheren|scissors|A2|t|things
Ordnung|f|-|order; tidiness|B1|x|things
Zeichen|n|Zeichen|sign; symbol|B1|x|things
Werkzeug|n|Werkzeuge|tool|B1|t|things
Buch|n|Bücher|book|A1|t|school
Heft|n|Hefte|notebook|A1|t|school
Stift|m|Stifte|pen|A1|t|school
Kuli|m|Kulis|ballpoint pen|A1|t|school
Bleistift|m|Bleistifte|pencil|A1|t|school
Papier|n|Papiere|paper|A1|t|school
Tafel|f|Tafeln|board (in class)|A1|t|school
Wörterbuch|n|Wörterbücher|dictionary|A1|t|school
Schule|f|Schulen|school|A1|l|school
Universität|f|Universitäten|university|A1|l|school
Klasse|f|Klassen|class; grade|A1|x|school
Kurs|m|Kurse|course|A1|e|school
Unterricht|m|-|lessons; class time|A1|e|school
Test|m|Tests|test|A1|e|school
Hausaufgabe|f|Hausaufgaben|homework|A1|x|school
Frage|f|Fragen|question|A1|x|school
Antwort|f|Antworten|answer|A1|x|school
Wort|n|Wörter|word|A1|x|school
Satz|m|Sätze|sentence|A1|x|school
Sprache|f|Sprachen|language|A1|x|school
Zahl|f|Zahlen|number; figure|A1|x|school
Zettel|m|Zettel|slip of paper; note|A2|t|school
Prüfung|f|Prüfungen|exam|A2|e|school
Aufgabe|f|Aufgaben|task; exercise|A2|x|school
Fehler|m|Fehler|mistake|A2|x|school
Beispiel|n|Beispiele|example|A2|x|school
Note|f|Noten|grade; musical note|A2|x|school
Fach|n|Fächer|school subject|A2|x|school
Zeugnis|n|Zeugnisse|report card; reference|B1|t|school
Abschluss|m|Abschlüsse|degree; conclusion|B2|x|school
Handy|n|Handys|cell phone|A1|t|tech
Telefon|n|Telefone|telephone|A1|t|tech
Computer|m|Computer|computer|A1|t|tech
Laptop|m|Laptops|laptop|A1|t|tech
Fernseher|m|Fernseher|TV set|A1|t|tech
E-Mail|f|E-Mails|email|A1|t|tech
Internet|n|-|internet|A1|x|tech
Kamera|f|Kameras|camera|A2|t|tech
Nachricht|f|Nachrichten|message; news|A2|t|tech
Programm|n|Programme|program|A2|t|tech
Bildschirm|m|Bildschirme|screen|B1|t|tech
Tastatur|f|Tastaturen|keyboard|B1|t|tech
Drucker|m|Drucker|printer|B1|t|tech
Datei|f|Dateien|file|B1|t|tech
Passwort|n|Passwörter|password|B1|t|tech
Akku|m|Akkus|battery (rechargeable)|B1|t|tech
Gerät|n|Geräte|device; appliance|B1|t|tech
Auto|n|Autos|car|A1|t|travel
Fahrrad|n|Fahrräder|bicycle|A1|t|travel
Bus|m|Busse|bus|A1|t|travel
Zug|m|Züge|train|A1|t|travel
Flugzeug|n|Flugzeuge|airplane|A1|t|travel
Taxi|n|Taxis|taxi|A1|t|travel
U-Bahn|f|U-Bahnen|subway|A1|t|travel
Fahrkarte|f|Fahrkarten|ticket (train, bus)|A1|t|travel
Ticket|n|Tickets|ticket|A1|t|travel
Koffer|m|Koffer|suitcase|A1|t|travel
Reise|f|Reisen|trip|A1|e|travel
Urlaub|m|Urlaube|vacation|A1|e|travel
Ferien|pl|Ferien|school holidays|A1|e|travel
Flughafen|m|Flughäfen|airport|A1|l|travel
Bahnhof|m|Bahnhöfe|train station|A1|l|travel
Haltestelle|f|Haltestellen|bus or tram stop|A1|l|travel
Hotel|n|Hotels|hotel|A1|l|travel
Schiff|n|Schiffe|ship|A2|t|travel
Straßenbahn|f|Straßenbahnen|tram|A2|t|travel
Pass|m|Pässe|passport|A2|t|travel
Ausweis|m|Ausweise|ID card|A2|t|travel
Rucksack|m|Rucksäcke|backpack|A2|t|travel
Gepäck|n|-|luggage|A2|t|travel
Ausflug|m|Ausflüge|outing; day trip|A2|e|travel
Fahrt|f|Fahrten|ride; drive|A2|e|travel
Verspätung|f|Verspätungen|delay|A2|x|travel
Hafen|m|Häfen|harbor|B1|l|travel
Grenze|f|Grenzen|border|B1|l|travel
Stadt|f|Städte|city|A1|l|city
Dorf|n|Dörfer|village|A1|l|city
Straße|f|Straßen|street|A1|l|city
Platz|m|Plätze|square; seat; room|A1|l|city
Park|m|Parks|park|A1|l|city
Weg|m|Wege|way; path|A1|l|city
Kirche|f|Kirchen|church|A1|l|city
Bank|f|Banken|bank (for money)|A1|l|city
Post|f|-|post office; mail|A1|l|city
Supermarkt|m|Supermärkte|supermarket|A1|l|city
Markt|m|Märkte|market|A1|l|city
Geschäft|n|Geschäfte|shop; business|A1|l|city
Bäckerei|f|Bäckereien|bakery|A1|l|city
Kino|n|Kinos|movie theater|A1|l|city
Theater|n|Theater|theater|A1|l|city
Museum|n|Museen|museum|A1|l|city
Schwimmbad|n|Schwimmbäder|swimming pool|A1|l|city
Zoo|m|Zoos|zoo|A1|l|city
Restaurant|n|Restaurants|restaurant|A1|l|food
Café|n|Cafés|café|A1|l|food
Büro|n|Büros|office|A1|l|work
Firma|f|Firmen|company|A1|l|work
Land|n|Länder|country; countryside|A1|l|nature
Laden|m|Läden|store|A2|l|city
Kneipe|f|Kneipen|pub|A2|l|city
Bibliothek|f|Bibliotheken|library|A2|l|city
Rathaus|n|Rathäuser|town hall|A2|l|city
Brücke|f|Brücken|bridge|A2|l|city
Ecke|f|Ecken|corner|A2|l|city
Kreuzung|f|Kreuzungen|intersection|A2|l|city
Ampel|f|Ampeln|traffic light|A2|t|city
Zentrum|n|Zentren|center|A2|l|city
Gebäude|n|Gebäude|building|A2|l|city
Turm|m|Türme|tower|A2|l|city
Stadion|n|Stadien|stadium|A2|l|city
Polizei|f|-|police|A2|l|city
Hauptstadt|f|Hauptstädte|capital city|A2|l|city
Fabrik|f|Fabriken|factory|B1|l|work
Apotheke|f|Apotheken|pharmacy|A1|l|health
Krankenhaus|n|Krankenhäuser|hospital|A1|l|health
Kopf|m|Köpfe|head|A1|b|body
Arm|m|Arme|arm|A1|b|body
Bein|n|Beine|leg|A1|b|body
Hand|f|Hände|hand|A1|b|body
Fuß|m|Füße|foot|A1|b|body
Auge|n|Augen|eye|A1|b|body
Ohr|n|Ohren|ear|A1|b|body
Nase|f|Nasen|nose|A1|b|body
Mund|m|Münder|mouth|A1|b|body
Zahn|m|Zähne|tooth|A1|b|body
Bauch|m|Bäuche|belly|A1|b|body
Rücken|m|Rücken|back|A1|b|body
Hals|m|Hälse|neck; throat|A1|b|body
Finger|m|Finger|finger|A1|b|body
Haar|n|Haare|hair|A1|b|body
Knie|n|Knie|knee|A2|b|body
Gesicht|n|Gesichter|face|A2|b|body
Schulter|f|Schultern|shoulder|A2|b|body
Körper|m|Körper|body|A2|b|body
Zeh|m|Zehen|toe|B1|b|body
Haut|f|Häute|skin|B1|b|body
Magen|m|Mägen|stomach|B1|b|body
Blut|n|-|blood|B1|x|body
Lunge|f|Lungen|lung|B2|b|body
Termin|m|Termine|appointment|A1|e|health
Krankheit|f|Krankheiten|illness|A2|x|health
Fieber|n|-|fever|A2|x|health
Erkältung|f|Erkältungen|cold (illness)|A2|x|health
Tablette|f|Tabletten|pill|A2|t|health
Medikament|n|Medikamente|medicine|A2|t|health
Gesundheit|f|-|health|A2|x|health
Schmerz|m|Schmerzen|pain|A2|x|health
Unfall|m|Unfälle|accident|B1|e|health
Spaß|m|Späße|fun|A1|x|feelings
Angst|f|Ängste|fear|A2|x|feelings
Liebe|f|-|love|A2|x|feelings
Glück|n|-|luck; happiness|A2|x|feelings
Stress|m|-|stress|A2|x|feelings
Lust|f|Lüste|desire; being in the mood|A2|x|feelings
Leben|n|Leben|life|A2|x|feelings
Freude|f|Freuden|joy|B1|x|feelings
Hoffnung|f|Hoffnungen|hope|B1|x|feelings
Gefühl|n|Gefühle|feeling|B1|x|feelings
Wut|f|-|anger|B1|x|feelings
Sorge|f|Sorgen|worry|B1|x|feelings
Ruhe|f|-|calm; quiet|B1|x|feelings
Mut|m|-|courage|B1|x|feelings
Tod|m|Tode|death|B1|x|feelings
Gewohnheit|f|Gewohnheiten|habit|B1|x|feelings
Verständnis|n|-|understanding|B2|x|feelings
Gedächtnis|n|Gedächtnisse|memory (the ability)|C1|x|feelings
Tag|m|Tage|day|A1|x|time
Woche|f|Wochen|week|A1|e|time
Monat|m|Monate|month|A1|x|time
Jahr|n|Jahre|year|A1|x|time
Stunde|f|Stunden|hour; lesson|A1|e|time
Minute|f|Minuten|minute|A1|x|time
Morgen|m|Morgen|morning|A1|x|time
Vormittag|m|Vormittage|late morning|A1|x|time
Mittag|m|Mittage|noon|A1|x|time
Nachmittag|m|Nachmittage|afternoon|A1|x|time
Abend|m|Abende|evening|A1|x|time
Nacht|f|Nächte|night|A1|e|time
Wochenende|n|Wochenenden|weekend|A1|e|time
Montag|m|Montage|Monday|A1|x|time
Januar|m|Januare|January|A1|x|time
Frühling|m|Frühlinge|spring|A1|x|time
Sommer|m|Sommer|summer|A1|x|time
Herbst|m|Herbste|fall (autumn)|A1|x|time
Winter|m|Winter|winter|A1|x|time
Zeit|f|Zeiten|time|A1|x|time
Uhr|f|Uhren|clock; watch; o'clock|A1|t|time
Uhrzeit|f|Uhrzeiten|time of day|A1|x|time
Geburtstag|m|Geburtstage|birthday|A1|e|time
Party|f|Partys|party|A1|e|time
Pause|f|Pausen|break|A1|e|time
Datum|n|Daten|date (on the calendar)|A1|x|time
Weihnachten|n|Weihnachten|Christmas|A1|x|time
Sekunde|f|Sekunden|second|A2|x|time
Feier|f|Feiern|celebration|A2|e|time
Fest|n|Feste|festival; feast|A2|e|time
Moment|m|Momente|moment|A2|x|time
Anfang|m|Anfänge|beginning|A2|x|time
Ende|n|Enden|end|A2|x|time
Jahrhundert|n|Jahrhunderte|century|B1|x|time
Zukunft|f|-|future|B1|x|time
Vergangenheit|f|-|past|B1|x|time
Gegenwart|f|-|present|B1|x|time
Zeitraum|m|Zeiträume|period of time|B2|x|time
Arbeit|f|Arbeiten|work; job|A1|x|work
Beruf|m|Berufe|profession|A1|x|work
Job|m|Jobs|job|A1|x|work
Problem|n|Probleme|problem|A2|x|work
Projekt|n|Projekte|project|A2|x|work
Idee|f|Ideen|idea|A2|x|work
Information|f|Informationen|information|A2|x|work
Stelle|f|Stellen|position; spot|B1|x|work
Besprechung|f|Besprechungen|meeting|B1|e|work
Erfahrung|f|Erfahrungen|experience|B1|x|work
Bewerbung|f|Bewerbungen|job application|B1|t|work
Lebenslauf|m|Lebensläufe|résumé|B1|t|work
Gehalt|n|Gehälter|salary|B1|x|work
Vertrag|m|Verträge|contract|B1|t|work
Ausbildung|f|Ausbildungen|vocational training|B1|x|work
Erfolg|m|Erfolge|success|B1|x|work
Ziel|n|Ziele|goal|B1|x|work
Lösung|f|Lösungen|solution|B1|x|work
Entscheidung|f|Entscheidungen|decision|B1|x|work
Vorschlag|m|Vorschläge|suggestion|B1|x|work
Ergebnis|n|Ergebnisse|result|B1|x|work
Kenntnis|f|Kenntnisse|knowledge (of something)|B2|x|work
Bereich|m|Bereiche|area; field|B2|x|work
Aufwand|m|-|effort; expense|C1|x|work
Wetter|n|-|weather|A1|x|nature
Sonne|f|Sonnen|sun|A1|x|nature
Regen|m|-|rain|A1|x|nature
Schnee|m|-|snow|A1|x|nature
Wind|m|Winde|wind|A1|x|nature
Baum|m|Bäume|tree|A1|t|nature
Blume|f|Blumen|flower|A1|t|nature
Wald|m|Wälder|forest|A1|l|nature
Berg|m|Berge|mountain|A1|l|nature
See|m|Seen|lake (die See: the sea)|A1|l|nature
Meer|n|Meere|sea; ocean|A1|l|nature
Fluss|m|Flüsse|river|A1|l|nature
Strand|m|Strände|beach|A1|l|nature
Wolke|f|Wolken|cloud|A2|x|nature
Himmel|m|Himmel|sky; heaven|A2|x|nature
Insel|f|Inseln|island|A2|l|nature
Feld|n|Felder|field|A2|l|nature
Wiese|f|Wiesen|meadow|A2|l|nature
Gras|n|Gräser|grass|A2|x|nature
Stein|m|Steine|stone|A2|t|nature
Erde|f|-|earth; soil|A2|x|nature
Welt|f|Welten|world|A2|x|nature
Natur|f|-|nature|A2|x|nature
Luft|f|-|air|A2|x|nature
Feuer|n|Feuer|fire|A2|x|nature
Mond|m|Monde|moon|A2|x|nature
Stern|m|Sterne|star|A2|x|nature
Umwelt|f|-|environment|B1|x|nature
Klima|n|-|climate|B1|x|nature
Gewitter|n|Gewitter|thunderstorm|B1|e|nature
Nachhaltigkeit|f|-|sustainability|C1|x|nature
Kleidung|f|-|clothing|A1|t|clothes
Hose|f|Hosen|pants|A1|t|clothes
Hemd|n|Hemden|shirt|A1|t|clothes
Kleid|n|Kleider|dress|A1|t|clothes
Rock|m|Röcke|skirt|A1|t|clothes
Jacke|f|Jacken|jacket|A1|t|clothes
Mantel|m|Mäntel|coat|A1|t|clothes
Schuh|m|Schuhe|shoe|A1|t|clothes
Socke|f|Socken|sock|A1|t|clothes
Pullover|m|Pullover|sweater|A1|t|clothes
T-Shirt|n|T-Shirts|T-shirt|A1|t|clothes
Mütze|f|Mützen|knit hat|A2|t|clothes
Hut|m|Hüte|hat|A2|t|clothes
Brille|f|Brillen|glasses|A2|t|clothes
Gürtel|m|Gürtel|belt|A2|t|clothes
Schal|m|Schals|scarf|A2|t|clothes
Handschuh|m|Handschuhe|glove|A2|t|clothes
Anzug|m|Anzüge|suit|B1|t|clothes
Kultur|f|Kulturen|culture|A2|x|society
Geschichte|f|Geschichten|history; story|A2|x|society
Gesellschaft|f|Gesellschaften|society; company|B1|x|society
Regierung|f|Regierungen|government|B1|x|society
Politik|f|-|politics|B1|x|society
Wirtschaft|f|-|economy|B1|x|society
Gesetz|n|Gesetze|law|B1|x|society
Recht|n|Rechte|right; law|B1|x|society
Staat|m|Staaten|state|B1|x|society
Wahl|f|Wahlen|election; choice|B1|e|society
Religion|f|Religionen|religion|B1|x|society
Freiheit|f|Freiheiten|freedom|B1|x|society
Sicherheit|f|-|safety; security|B1|x|society
Wissenschaft|f|Wissenschaften|science|B1|x|society
Bildung|f|-|education|B1|x|society
Meinung|f|Meinungen|opinion|B1|x|society
Möglichkeit|f|Möglichkeiten|possibility|B1|x|society
Wahrheit|f|Wahrheiten|truth|B1|x|society
Kunst|f|Künste|art|B1|x|society
Ausstellung|f|Ausstellungen|exhibition|B1|e|society
Vorteil|m|Vorteile|advantage|B1|x|society
Nachteil|m|Nachteile|disadvantage|B1|x|society
Unterschied|m|Unterschiede|difference|B1|x|society
Bedeutung|f|Bedeutungen|meaning; importance|B1|x|society
Wissen|n|-|knowledge|B1|x|society
Gerechtigkeit|f|-|justice|B2|x|society
Verantwortung|f|Verantwortungen|responsibility|B2|x|society
Entwicklung|f|Entwicklungen|development|B2|x|society
Forschung|f|Forschungen|research|B2|x|society
Verhältnis|n|Verhältnisse|relationship; ratio|B2|x|society
Umfrage|f|Umfragen|survey|B2|x|society
Zusammenhang|m|Zusammenhänge|connection; context|B2|x|society
Voraussetzung|f|Voraussetzungen|prerequisite|B2|x|society
Herausforderung|f|Herausforderungen|challenge|B2|x|society
Auswirkung|f|Auswirkungen|effect; impact|B2|x|society
Ursache|f|Ursachen|cause|B2|x|society
Folge|f|Folgen|consequence|B2|x|society
Zustand|m|Zustände|condition; state|B2|x|society
Ansicht|f|Ansichten|view; opinion|B2|x|society
Eigenschaft|f|Eigenschaften|quality; trait|B2|x|society
Maßnahme|f|Maßnahmen|measure (step taken)|B2|x|society
Ausnahme|f|Ausnahmen|exception|B2|x|society
Vorurteil|n|Vorurteile|prejudice|B2|x|society
Einfluss|m|Einflüsse|influence|B2|x|society
Hintergrund|m|Hintergründe|background|B2|x|society
Gegensatz|m|Gegensätze|contrast; opposite|B2|x|society
Ereignis|n|Ereignisse|event|B2|e|society
Beitrag|m|Beiträge|contribution; post|B2|x|society
Tatsache|f|Tatsachen|fact|B2|x|society
Publikum|n|-|audience|B2|x|society
Anspruch|m|Ansprüche|claim; high standard|C1|x|society
Bestandteil|m|Bestandteile|component|C1|x|society
Gleichgewicht|n|-|balance|C1|x|society
Wahrnehmung|f|Wahrnehmungen|perception|C1|x|society
Widerspruch|m|Widersprüche|contradiction|C1|x|society
Zugang|m|Zugänge|access|C1|x|society
Rücksicht|f|Rücksichten|consideration (for others)|C1|x|society
Vorgang|m|Vorgänge|process; procedure|C1|x|society
Grundlage|f|Grundlagen|basis|C1|x|society
Bewusstsein|n|-|awareness; consciousness|C1|x|society
Erkenntnis|f|Erkenntnisse|insight; finding|C1|x|society
Verzicht|m|Verzichte|doing without|C1|x|society
`;

export const GENDERS = ["m", "f", "n", "pl"];
export const ARTICLE = { m: "der", f: "die", n: "das", pl: "die" };
export const GENDER_NAME = { m: "masculine", f: "feminine", n: "neuter", pl: "plural only" };
export const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
export const KINDS = { p: "person", a: "animal", t: "thing", l: "place", f: "food or drink", b: "body part", e: "event or time", x: "idea or other" };

export const TOPICS = [
  { id: "people", name: "People" },
  { id: "family", name: "Family" },
  { id: "food", name: "Food & drink" },
  { id: "home", name: "Home" },
  { id: "city", name: "Around town" },
  { id: "travel", name: "Travel" },
  { id: "school", name: "School & language" },
  { id: "work", name: "Work" },
  { id: "tech", name: "Tech" },
  { id: "things", name: "Everyday things" },
  { id: "body", name: "Body" },
  { id: "health", name: "Health" },
  { id: "clothes", name: "Clothes" },
  { id: "nature", name: "Nature & weather" },
  { id: "animals", name: "Animals" },
  { id: "time", name: "Time" },
  { id: "feelings", name: "Feelings & life" },
  { id: "society", name: "Society & ideas" },
];

// Genitives that don't follow -s / -es.
export const GEN_OVERRIDES = { Bus: "Busses" };

function parse(line) {
  const [de, g, pl, en, level, kind, topic, oblique, gen] = line.split("|").map(s => s.trim());
  const weak = g === "mw";
  return {
    id: de,
    de,
    gender: weak ? "m" : g,
    weak,
    plural: pl === "-" ? null : pl,
    en,
    level,
    kind,
    topic,
    ...(weak ? { oblique } : {}),
    ...(gen ? { gen } : {}),
  };
}

export const nouns = RAW.trim().split("\n").filter(Boolean).map(parse);
export const nounsById = new Map(nouns.map(n => [n.id, n]));
