// Medien: the best free German to listen to, watch and read, sorted by
// level, plus the places to find people to speak with. Links go to the
// official source. YouTube playlists play right in the app (embedded from
// youtube-nocookie.com), radio streams play with the browser's own audio
// player, and everything else opens in a new tab.
//
//   kind    course, youtube, podcast, news, radio, show, music, book,
//           people (speaking partners) or tool
//   levels  the CEFR levels it suits (from, to)
//   use     how to get the most from it
//   free    false when it costs money (we say so)
//   embed   { yt: playlist id } or { audio: stream url }
//   watch   true if it counts as listening practice in the daily plan

export const KINDS = [
  { id: "course", name: "Courses", en: "Step-by-step series" },
  { id: "youtube", name: "YouTube", en: "Channels and playlists" },
  { id: "podcast", name: "Podcasts", en: "To listen on the go" },
  { id: "news", name: "News", en: "Easy and real news" },
  { id: "show", name: "Shows & films", en: "TV, series, kids' TV" },
  { id: "music", name: "Music", en: "Songs with clear lyrics" },
  { id: "radio", name: "Radio", en: "Live, all day" },
  { id: "book", name: "Books", en: "Graded readers to classics" },
  { id: "people", name: "Speak with people", en: "Real conversations" },
  { id: "tool", name: "Tools", en: "Dictionaries and helpers" },
];

/** An Open Library search: editions, libraries and where to borrow it. */
const lib = q => `https://openlibrary.org/search?q=${encodeURIComponent(q)}`;
const uploads = channelId => `UU${channelId.slice(2)}`;

export const MEDIA = [
  // ── courses ──────────────────────────────────────────────────────
  { id: "nicos-weg-a1", kind: "course", title: "Nicos Weg: the film (A1)", by: "Deutsche Welle", levels: ["A1", "A1"], url: "https://learngerman.dw.com/en/nicos-weg/c-36519789", embed: { yt: "PLs7zUO7VPyJ7n29SeiN1tK4Z-Alh1WHyM" }, watch: true, blurb: "A free video course that follows Nico, newly arrived in Germany. Every episode has exercises on the DW site.", use: "One episode a day. Watch once with English subtitles, once with German, then do the DW exercises." },
  { id: "nicos-weg-a2", kind: "course", title: "Nicos Weg A2", by: "Deutsche Welle", levels: ["A2", "A2"], url: "https://learngerman.dw.com/en/nicos-weg/c-36519789", embed: { yt: "PLs7zUO7VPyJ7YxTq_g2Rcl3Jthd5bpTdY" }, watch: true, blurb: "Nico's story goes on: work, flat hunting, friends. Short episodes with clear speech.", use: "Pause after each scene and repeat the lines out loud." },
  { id: "nicos-weg-b1", kind: "course", title: "Nicos Weg B1", by: "Deutsche Welle", levels: ["B1", "B1"], url: "https://learngerman.dw.com/en/nicos-weg/c-36519789", embed: { yt: "PLs7zUO7VPyJ5razSfhOUVbTv9q6SAuPx-" }, watch: true, blurb: "The B1 season: longer scenes, more natural speed.", use: "Try German subtitles only. Write down three new phrases an episode." },
  { id: "jojo", kind: "course", title: "Jojo sucht das Glück", by: "Deutsche Welle", levels: ["B1", "B2"], url: "https://learngerman.dw.com", embed: { yt: "PLB92CD6B288E5DB61" }, watch: true, blurb: "A telenovela made for learners: Jojo moves from Brazil to Cologne. Three seasons.", use: "Binge it like a real show. It's the easiest jump from learner German to TV German." },
  { id: "anja-a1", kind: "course", title: "German for beginners: 63 lessons", by: "Learn German with Anja", levels: ["A1", "A1"], url: "https://www.youtube.com/@LearnGermanwithAnja", embed: { yt: "PLYzp2xhTw9W1Z9RvnCoveC0W7pkwUMHXy" }, watch: true, blurb: "A complete, cheerful A1 course in short lessons, explained in English.", use: "Pair a lesson with the matching unit on the Pfad." },
  { id: "anja-a2", kind: "course", title: "Upper beginner German (A2)", by: "Learn German with Anja", levels: ["A2", "A2"], url: "https://www.youtube.com/@LearnGermanwithAnja", embed: { yt: "PLYzp2xhTw9W1s235dm4ivkPLplaMckaGz" }, watch: true, blurb: "The A2 follow-up course.", use: "One lesson, then practice the grammar in Üben." },
  { id: "anja-b1", kind: "course", title: "Reise mit mir um die Welt (B1)", by: "Learn German with Anja", levels: ["B1", "B1"], url: "https://www.youtube.com/@LearnGermanwithAnja", embed: { yt: "PLYzp2xhTw9W1q9Z577ViHvWXiktfyUCQK" }, watch: true, blurb: "Travel episodes in German for intermediate learners.", use: "Watch without English and retell each episode in three sentences." },
  { id: "language-transfer", kind: "course", title: "Language Transfer: Complete German", by: "Language Transfer", levels: ["A1", "B1"], url: "https://www.languagetransfer.org/courses#german", app: "audio", blurb: "A free audio course that teaches you to think your way to German sentences. Already built into DeutschFuchs.", use: "One or two tracks a day in the Audio tab. Pause and answer before the student does." },
  { id: "vhs", kind: "course", title: "VHS-Lernportal", by: "Deutscher Volkshochschul-Verband", levels: ["A1", "B1"], url: "https://www.vhs-lernportal.de", blurb: "Germany's free official online German course (A1 to B1) with tutors who correct your writing.", use: "Sign up free. Its writing tasks get corrected by real teachers." },
  { id: "dfd", kind: "course", title: "Deutsch für dich", by: "Goethe-Institut", levels: ["A1", "B2"], url: "https://www.goethe.de/prj/dfd/en/home.cfm", blurb: "Free exercises, videos and a forum from the Goethe-Institut.", use: "Good for extra grammar exercises when a unit feels shaky." },

  // ── YouTube ──────────────────────────────────────────────────────
  { id: "easy-german-a1", kind: "youtube", title: "Easy German: A1 street interviews", by: "Easy German", levels: ["A1", "A2"], url: "https://www.youtube.com/@EasyGerman", embed: { yt: "PLk1fjOl39-50kWobutO8NVFzbw9PHtbbg" }, watch: true, blurb: "Real people on the street, real German, with German and English subtitles.", use: "Your first taste of how people really talk. Pause and read the German subtitles out loud." },
  { id: "super-easy-german", kind: "youtube", title: "Super Easy German", by: "Easy German", levels: ["A1", "A2"], url: "https://www.youtube.com/@EasyGerman", embed: { yt: "PLk1fjOl39-53GxQIn1Hxdouokf0J0SDpl" }, watch: true, blurb: "Grammar and words for beginners, slowly and with lots of examples.", use: "Watch the episode that matches today's unit." },
  { id: "easy-german-a2", kind: "youtube", title: "Easy German A2", by: "Easy German", levels: ["A2", "A2"], url: "https://www.youtube.com/@EasyGerman", embed: { yt: "PLk1fjOl39-5201BUdhtOM_x23poNvLouT" }, watch: true, blurb: "Street interviews and topics for advanced beginners.", use: "Shadow one answer you like: same words, same rhythm." },
  { id: "easy-german-b1", kind: "youtube", title: "Easy German B1", by: "Easy German", levels: ["B1", "B1"], url: "https://www.youtube.com/@EasyGerman", embed: { yt: "PLk1fjOl39-53yooogv6RaJAK29mx7nz1d" }, watch: true, blurb: "Everyday topics at natural speed, subtitled.", use: "German subtitles only. Note phrases you'd use yourself." },
  { id: "easy-german-b2", kind: "youtube", title: "Easy German B2", by: "Easy German", levels: ["B2", "B2"], url: "https://www.youtube.com/@EasyGerman", embed: { yt: "PLk1fjOl39-51lvdiuQYsLW-0aGIdNNknA" }, watch: true, blurb: "Longer conversations and debates.", use: "Try it without subtitles first, then check." },
  { id: "easy-german-c1", kind: "youtube", title: "Easy German C1", by: "Easy German", levels: ["C1", "C1"], url: "https://www.youtube.com/@EasyGerman", embed: { yt: "PLk1fjOl39-53pjPz2VLCeu5vjOUMKZ22O" }, watch: true, blurb: "Fast, natural German about culture and society.", use: "Listen while doing something else; you're now training your ear, not studying." },
  { id: "dfe", kind: "youtube", title: "Deutsch für Euch: the cases", by: "Deutsch für Euch", levels: ["A1", "B2"], url: "https://www.youtube.com/@deutschfuereuch", embed: { yt: "PLDl7JofqmDnEE6YdsvLxleRq5Uqk14hrR" }, watch: true, blurb: "Clear, thorough grammar explanations in English. The cases playlist is a classic.", use: "When a grammar point in the Pfad won't click, watch the matching video." },
  { id: "laura", kind: "youtube", title: "German with Laura", by: "German with Laura", levels: ["A1", "B1"], url: "https://www.youtube.com/@germanwithlaura", embed: { yt: uploads("UCkMHiPVq_Zl55BeBofIhXog") }, watch: true, blurb: "Short, friendly lessons on grammar, words and everyday phrases.", use: "Great for 10-minute days." },
  { id: "marija", kind: "youtube", title: "Deutsch mit Marija", by: "Deutsch mit Marija", levels: ["A2", "C1"], url: "https://www.youtube.com/@Deutschmitmarija", embed: { yt: uploads("UCCAI6jmeW5hWz2-jaLPqLUQ") }, watch: true, blurb: "Grammar, exam prep and speaking tips, mostly taught in German.", use: "Good once you can follow German explanations (A2+)." },
  { id: "niklas", kind: "youtube", title: "German with Niklas", by: "German with Niklas", levels: ["A2", "B2"], url: "https://www.youtube.com/@GermanwithNiklas", watch: true, blurb: "Slow, clear German about everyday topics.", use: "Comprehensible input: understand most of it, learn the rest from context." },
  { id: "benjamin", kind: "youtube", title: "Deutsch mit Benjamin", by: "Deutsch mit Benjamin", levels: ["B1", "C1"], url: "https://www.youtube.com/@DeutschmitBenjamin", embed: { yt: uploads("UC1xaY8XtSMaJN38RYJoGGCg") }, watch: true, blurb: "Spoken German, colloquial phrases and culture, all in German.", use: "Best for sounding natural: he teaches what people actually say." },
  { id: "get-germanized", kind: "youtube", title: "Get Germanized", by: "Get Germanized", levels: ["B1", "C1"], url: "https://www.youtube.com/@GetGermanized", embed: { yt: uploads("UCesZBmRS6IgZ3uuiB8RdX0A") }, watch: true, blurb: "Life in Germany, culture and language, partly in German.", use: "Watch for culture as much as language." },
  { id: "lingoni", kind: "youtube", title: "lingoni GERMAN", by: "lingoni", levels: ["A1", "B2"], url: "https://www.youtube.com/@lingoniGERMAN", embed: { yt: uploads("UClBrbJXNh2sFxOuvH4o5H9g") }, watch: true, blurb: "Structured grammar and vocabulary lessons by level.", use: "Use it as a second explanation next to the Pfad." },
  { id: "kurzgesagt", kind: "youtube", title: "Dinge Erklärt – Kurzgesagt", by: "Kurzgesagt", levels: ["B2", "C1"], url: "https://www.youtube.com/@KurzgesagtDE", embed: { yt: uploads("UCwRH985XgMYXQ6NxXDo8npw") }, watch: true, blurb: "The famous animated science videos, voiced in German.", use: "Watch one you've seen in English first: you'll follow far more." },
  { id: "mrwissen2go", kind: "youtube", title: "MrWissen2go", by: "funk / ZDF", levels: ["B2", "C1"], url: "https://www.youtube.com/@MrWissen2go", embed: { yt: uploads("UCZHpIFMfoJJ_1QxNGLJTzyA") }, watch: true, blurb: "Politics and current affairs explained fast and clearly.", use: "Real native speed. Turn on German subtitles." },
  { id: "simplicissimus", kind: "youtube", title: "Simplicissimus", by: "funk", levels: ["C1", "C1"], url: "https://www.youtube.com/@Simplicissimus", embed: { yt: uploads("UCKGMHVipEvuZudhHD05FOYA") }, watch: true, blurb: "Documentary-style stories about business, history and society.", use: "For C1: listen like a native would." },
  { id: "galileo", kind: "youtube", title: "Galileo", by: "ProSieben", levels: ["B2", "C1"], url: "https://www.youtube.com/@Galileo", watch: true, blurb: "Popular science and everyday curiosities, like a German Discovery Channel.", use: "Pictures carry the meaning, so it's easier than it sounds." },

  // ── podcasts ─────────────────────────────────────────────────────
  { id: "coffee-break", kind: "podcast", title: "Coffee Break German", by: "Coffee Break Languages", levels: ["A1", "B1"], url: "https://coffeebreaklanguages.com/coffeebreakgerman/", embed: { yt: uploads("UCEmoFsbCdP3X_psn5EZozLw") }, watch: true, blurb: "A teacher and a learner work through German together, explained in English.", use: "Commute listening. Answer out loud before the learner does." },
  { id: "slow-german", kind: "podcast", title: "Slow German", by: "Annik Rubens", levels: ["A2", "B1"], url: "https://slowgerman.com", watch: true, blurb: "Short episodes about life in Germany, read slowly and clearly.", use: "Listen twice: once just listening, once reading the transcript." },
  { id: "easy-german-podcast", kind: "podcast", title: "Easy German Podcast", by: "Easy German", levels: ["B1", "C1"], url: "https://www.easygerman.fm", embed: { yt: "PLk1fjOl39-52AXeDQz2WPVv-wZnkjldoX" }, watch: true, blurb: "Cari and Manuel chat about life in Germany and your questions. Real, relaxed spoken German.", use: "The best model for casual, natural speech. Steal their phrases." },
  { id: "dw-langsam", kind: "podcast", title: "Langsam gesprochene Nachrichten", by: "Deutsche Welle", levels: ["B1", "B2"], url: "https://learngerman.dw.com/de/langsam-gesprochene-nachrichten/s-60040332", watch: true, blurb: "The day's news, read slowly, with the full text.", use: "Read along, then listen again without the text." },
  { id: "dw-top-thema", kind: "podcast", title: "Top-Thema mit Vokabeln", by: "Deutsche Welle", levels: ["B1", "B1"], url: "https://learngerman.dw.com/de/top-thema/s-55667476", watch: true, blurb: "A short weekly story with audio, transcript, word list and a quiz.", use: "A perfect Saturday task: listen, read, do the quiz." },
  { id: "ard-audiothek", kind: "podcast", title: "ARD Audiothek", by: "ARD", levels: ["B2", "C1"], url: "https://www.ardaudiothek.de", watch: true, blurb: "Thousands of free German podcasts, radio plays and audiobooks.", use: "Search for a topic you love (true crime, sport, history)." },
  { id: "lage", kind: "podcast", title: "Lage der Nation", by: "Philip Banse & Ulf Buermeyer", levels: ["C1", "C1"], url: "https://lagedernation.org", watch: true, blurb: "Germany's best-known politics podcast: two people talking through the week's news.", use: "Long-form natural conversation once you're at C1." },

  // ── news ─────────────────────────────────────────────────────────
  { id: "nachrichtenleicht", kind: "news", title: "nachrichtenleicht", by: "Deutschlandfunk", levels: ["A2", "B1"], url: "https://www.nachrichtenleicht.de", watch: true, blurb: "The week's news in simple German, with audio for every article and a glossary.", use: "Read one article, then listen to it. Three a week is plenty." },
  { id: "tagesschau-einfach", kind: "news", title: "tagesschau in Einfacher Sprache", by: "ARD tagesschau", levels: ["A2", "B1"], url: "https://www.tagesschau.de/tagesschau_in_einfacher_sprache", watch: true, blurb: "Germany's main news show, retold in plain German.", use: "Watch the easy version, then the real one on the same story." },
  { id: "mdr-leicht", kind: "news", title: "Nachrichten in Leichter Sprache", by: "MDR", levels: ["A1", "A2"], url: "https://www.mdr.de/nachrichten-leicht", blurb: "Very short, very simple news items: the easiest real news there is.", use: "Your first real German news, from A1." },
  { id: "logo", kind: "news", title: "logo! Kindernachrichten", by: "ZDF", levels: ["B1", "B1"], url: "https://www.zdf.de/kinder/logo", watch: true, blurb: "Daily news for kids: clear speech, everything explained.", use: "No shame in kids' news: it's how many Germans' parents learned too." },
  { id: "tagesschau-100", kind: "news", title: "tagesschau in 100 Sekunden", by: "ARD tagesschau", levels: ["B2", "C1"], url: "https://www.tagesschau.de/multimedia/sendung/tagesschau_in_100_sekunden", watch: true, blurb: "The news in 100 seconds, updated through the day.", use: "Listen every morning. Once you understand it, you're close to C1 listening." },
  { id: "dw-kurz", kind: "news", title: "Kurz und leicht: video news (A2)", by: "Deutsche Welle", levels: ["A2", "A2"], url: "https://www.youtube.com/@dwlearngerman", embed: { yt: "PLs7zUO7VPyJ4yqjW6XecW42RMjTid_kKF" }, watch: true, blurb: "Short video news reports in easy German.", use: "Watch, then say what happened in one sentence." },
  { id: "dw-gesellschaft", kind: "news", title: "Gesellschaft in Deutschland (B2/C1)", by: "Deutsche Welle", levels: ["B2", "C1"], url: "https://www.youtube.com/@dwlearngerman", embed: { yt: "PLs7zUO7VPyJ6jZP-s6dlkINuEjFPvKMG0" }, watch: true, blurb: "Reports about society in Germany for advanced learners.", use: "Good discussion material for a tandem partner." },
  { id: "dw-video-thema", kind: "news", title: "Das Video-Thema (B2/C1)", by: "Deutsche Welle", levels: ["B2", "C1"], url: "https://www.youtube.com/@dwlearngerman", embed: { yt: "PL5113EDF7E1116D32" }, watch: true, blurb: "Short documentary reports with transcripts on the DW site.", use: "Summarize each video out loud in one minute." },

  // ── shows ────────────────────────────────────────────────────────
  { id: "maus", kind: "show", title: "Die Sendung mit der Maus", by: "WDR", levels: ["A2", "B1"], url: "https://www.wdrmaus.de", watch: true, blurb: "Germany's beloved kids' show that explains how things work. Slow, clear and genuinely interesting.", use: "The Sachgeschichten (explainer clips) are perfect 5-minute listening." },
  { id: "ard-mediathek", kind: "show", title: "ARD Mediathek", by: "ARD", levels: ["B1", "C1"], url: "https://www.ardmediathek.de", watch: true, blurb: "Free German TV: Tatort, documentaries, series, most with German subtitles (UT).", use: "Turn on the UT button for German subtitles." },
  { id: "zdf-mediathek", kind: "show", title: "ZDF Mediathek", by: "ZDF", levels: ["B1", "C1"], url: "https://www.zdf.de", watch: true, blurb: "Free German TV from ZDF: crime, comedy, documentaries.", use: "Pick a series and stick with it: same voices, easier every episode." },
  { id: "dark", kind: "show", title: "Dark", by: "Netflix", levels: ["B2", "C1"], url: "https://www.netflix.com/title/80100172", free: false, watch: true, blurb: "The time-travel mystery set in a small German town. Clear, serious speech.", use: "Use German audio with German subtitles. Language Reactor helps." },
  { id: "babylon-berlin", kind: "show", title: "Babylon Berlin", by: "ARD / Sky", levels: ["B2", "C1"], url: "https://www.ardmediathek.de", free: false, watch: true, blurb: "Crime drama in 1920s Berlin. Seasons sometimes stream free in the ARD Mediathek.", use: "Advanced: lots of period slang. German subtitles on." },
  { id: "how-to-sell", kind: "show", title: "How to Sell Drugs Online (Fast)", by: "Netflix", levels: ["B2", "C1"], url: "https://www.netflix.com/title/80218448", free: false, watch: true, blurb: "Teen comedy with very current youth slang.", use: "For learning how young Germans really talk." },
  { id: "tuerkisch", kind: "show", title: "Türkisch für Anfänger", by: "ARD", levels: ["B1", "B2"], url: "https://www.ardmediathek.de", watch: true, blurb: "A family comedy about a German-Turkish patchwork family. Everyday dialogue, lots of humor.", use: "Short episodes, great for everyday speech." },

  // ── music ────────────────────────────────────────────────────────
  { id: "dw-auf-tour", kind: "music", title: "Deutsch lernen mit Musik: Auf Tour", by: "Deutsche Welle", levels: ["A2", "B1"], url: "https://www.youtube.com/@dwlearngerman", embed: { yt: "PLs7zUO7VPyJ5Eg0NOtF9g-RhqA25v385c" }, watch: true, blurb: "German bands and their songs, explained for learners.", use: "Learn one chorus by heart. Songs stick like nothing else." },
  { id: "dfe-music", kind: "music", title: "German music discovery mix", by: "Deutsch für Euch", levels: ["A2", "C1"], url: "https://www.youtube.com/@deutschfuereuch", embed: { yt: "PLDl7JofqmDnHdrMEKOA9grAkiz3JApWhz" }, watch: true, blurb: "A long playlist of modern German songs across genres.", use: "Put it on in the background and note the songs you like." },
  { id: "lyricstraining", kind: "music", title: "LyricsTraining", by: "LyricsTraining", levels: ["A1", "B2"], url: "https://lyricstraining.com/de", blurb: "Fill in the missing words of German songs as they play.", use: "Beginner mode first. Five minutes is a great warm-up." },
  {
    id: "songs", kind: "music", title: "Songs with clear lyrics", by: "DeutschFuchs picks", levels: ["A2", "B2"], watch: true,
    blurb: "Modern German songs where you can hear every word.",
    use: "Look up the lyrics, sing the chorus, then try the verses.",
    songs: [
      ["Tim Bendzko", "Nur noch kurz die Welt retten"],
      ["Mark Forster", "Chöre"],
      ["AnnenMayKantereit", "Pocahontas"],
      ["Wir sind Helden", "Nur ein Wort"],
      ["Juli", "Perfekte Welle"],
      ["Silbermond", "Das Beste"],
      ["Peter Fox", "Haus am See"],
      ["Andreas Bourani", "Auf uns"],
      ["Clueso", "Gewinner"],
      ["Nena", "99 Luftballons"],
      ["Cro", "Easy"],
      ["Die Ärzte", "Junge"],
      ["Rammstein", "Sonne"],
      ["Helene Fischer", "Atemlos durch die Nacht"],
      ["Max Raabe", "Küssen kann man nicht alleine"],
    ],
  },

  // ── radio ────────────────────────────────────────────────────────
  { id: "dlf", kind: "radio", title: "Deutschlandfunk", by: "Deutschlandradio", levels: ["C1", "C1"], url: "https://www.deutschlandfunk.de", embed: { audio: "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3" }, watch: true, blurb: "News and talk, all day. Clear standard German.", use: "Keep it on in the background. The news on the hour is the best practice." },
  { id: "dlf-nova", kind: "radio", title: "Deutschlandfunk Nova", by: "Deutschlandradio", levels: ["B2", "C1"], url: "https://www.deutschlandfunknova.de", embed: { audio: "https://st03.sslstream.dlf.de/dlf/03/128/mp3/stream.mp3" }, watch: true, blurb: "Young, relaxed talk radio about science, society and life.", use: "More casual German than Deutschlandfunk." },
  { id: "1live", kind: "radio", title: "1LIVE", by: "WDR", levels: ["B1", "C1"], url: "https://www1.wdr.de/radio/1live/", embed: { audio: "https://wdr-1live-live.icecastssl.wdr.de/wdr/1live/live/mp3/128/stream.mp3" }, watch: true, blurb: "Pop radio from Cologne with chatty presenters.", use: "Music plus short bursts of fast, casual talk." },
  { id: "bayern3", kind: "radio", title: "Bayern 3", by: "BR", levels: ["B1", "C1"], url: "https://www.bayern3.de", embed: { audio: "https://dispatcher.rndfnk.com/br/br3/live/mp3/mid" }, watch: true, blurb: "Bavaria's pop station, with traffic and local news.", use: "Hear a touch of southern accent." },
  { id: "radioeins", kind: "radio", title: "radioeins", by: "rbb", levels: ["B2", "C1"], url: "https://www.radioeins.de", embed: { audio: "https://dispatcher.rndfnk.com/rbb/radioeins/live/mp3/mid" }, watch: true, blurb: "Berlin's music and culture station.", use: "Good music, smart talk." },
  { id: "oe3", kind: "radio", title: "Hitradio Ö3", by: "ORF (Austria)", levels: ["B2", "C1"], url: "https://oe3.orf.at", embed: { audio: "https://orf-live.ors-shoutcast.at/oe3-q2a" }, watch: true, blurb: "Austria's biggest pop station.", use: "Train your ear for Austrian German." },
  { id: "srf3", kind: "radio", title: "SRF 3", by: "SRF (Switzerland)", levels: ["C1", "C1"], url: "https://www.srf.ch/radio-srf-3", embed: { audio: "https://stream.srg-ssr.ch/m/drs3/mp3_128" }, watch: true, blurb: "Swiss pop radio, much of it in Swiss German.", use: "A fun challenge: Swiss German is very different from standard German." },
  { id: "radio-garden", kind: "radio", title: "Radio Garden", by: "Radio Garden", levels: ["B1", "C1"], url: "https://radio.garden", blurb: "Spin a globe and listen to any local station in Germany, Austria or Switzerland.", use: "Find the station from a town you'd like to visit." },

  // ── books ────────────────────────────────────────────────────────
  { id: "bookfox-de", kind: "book", title: "German books in BookFox", by: "Project Gutenberg via BookFox", levels: ["A1", "C2"], href: "/books?lang=de&level=B1", blurb: "Free German classics (Grimm, Kafka, Goethe) to read right here, with a dictionary, sorted by reading level A1 to C2.", use: "Start with Grimms Märchen: short, simple, famous." },
  { id: "gutenberg-de", kind: "book", title: "Projekt Gutenberg-DE", by: "Projekt Gutenberg", levels: ["B1", "C1"], url: "https://www.projekt-gutenberg.org", blurb: "A huge free library of German literature.", use: "Fairy tales and Kafka's short stories are good first reads." },
  { id: "kleine-prinz", kind: "book", url: lib("Der kleine Prinz"), title: "Der kleine Prinz", by: "Antoine de Saint-Exupéry (German translation)", levels: ["A2", "B1"], free: false, blurb: "Short, simple sentences and a story you may already know.", use: "Read it with the English next to it the first time." },
  { id: "emil", kind: "book", url: lib("Emil und die Detektive Kästner"), title: "Emil und die Detektive", by: "Erich Kästner", levels: ["B1", "B1"], free: false, blurb: "A classic kids' detective story set in 1920s Berlin.", use: "A chapter a day." },
  { id: "doppelte-lottchen", kind: "book", url: lib("Das doppelte Lottchen Kästner"), title: "Das doppelte Lottchen", by: "Erich Kästner", levels: ["B1", "B1"], free: false, blurb: "Twins swap places: the story behind The Parent Trap.", use: "Light, funny, clear German." },
  { id: "harry-potter", kind: "book", url: lib("Harry Potter und der Stein der Weisen"), title: "Harry Potter und der Stein der Weisen", by: "J. K. Rowling (German translation)", levels: ["B1", "B2"], free: false, blurb: "A story you know well, so you can follow the German.", use: "Get the audiobook (Rufus Beck) too and read along." },
  { id: "momo", kind: "book", url: lib("Momo Michael Ende"), title: "Momo", by: "Michael Ende", levels: ["B2", "B2"], free: false, blurb: "A modern German classic about time and the men in grey.", use: "Your first real German novel." },
  { id: "tschick", kind: "book", url: lib("Tschick Herrndorf"), title: "Tschick", by: "Wolfgang Herrndorf", levels: ["B2", "C1"], free: false, blurb: "Two teenagers steal a car and drive across Germany. Funny, spoken style.", use: "Read for the casual teenage voice." },
  { id: "leo-co", kind: "book", url: lib("Leo & Co. Klett"), title: "Leo & Co. graded readers", by: "Klett / Langenscheidt", levels: ["A1", "A2"], free: false, blurb: "Short stories written for learners, with audio and exercises.", use: "The easiest way into reading whole stories." },

  // ── people ───────────────────────────────────────────────────────
  { id: "tandem", kind: "people", title: "Tandem", by: "Tandem", levels: ["A2", "C1"], url: "https://www.tandem.net", blurb: "Free app to find native German speakers who want to learn English. Text, voice and video.", use: "Find one partner and meet every week: 30 minutes German, 30 minutes English." },
  { id: "hellotalk", kind: "people", title: "HelloTalk", by: "HelloTalk", levels: ["A2", "C1"], url: "https://www.hellotalk.com", blurb: "Language exchange chat. Natives correct your messages right in the chat.", use: "Write a few messages a day. Corrections from natives are gold." },
  { id: "italki", kind: "people", title: "italki community tutors", by: "italki", levels: ["A1", "C1"], url: "https://www.italki.com", free: false, blurb: "Book 30-minute conversation lessons with German tutors, often from about $10.", use: "The single fastest way to start speaking: one conversation lesson a week." },
  { id: "meetup", kind: "people", title: "Sprachcafé / Stammtisch", by: "Meetup and local groups", levels: ["A2", "C1"], url: "https://www.meetup.com", blurb: "Language cafés meet in most cities, in person and online. Search \"German conversation\" or \"Deutsch Stammtisch\".", use: "Go once a month. Practice the Party conversations in Gespräche first." },

  // ── tools ────────────────────────────────────────────────────────
  { id: "dictcc", kind: "tool", title: "dict.cc", by: "dict.cc", levels: ["A1", "C1"], url: "https://www.dict.cc", blurb: "A big German–English dictionary with genders, plurals and audio.", use: "Always look up the article and plural, not just the meaning." },
  { id: "leo", kind: "tool", title: "LEO", by: "LEO", levels: ["A1", "C1"], url: "https://dict.leo.org", blurb: "Dictionary with full conjugation and declension tables and a forum.", use: "Check a verb's forms or a tricky noun's cases." },
  { id: "dwds", kind: "tool", title: "DWDS", by: "Berlin-Brandenburg Academy", levels: ["B1", "C1"], url: "https://www.dwds.de", blurb: "German–German dictionary with example sentences from real texts.", use: "See how a word is really used." },
  { id: "forvo", kind: "tool", title: "Forvo", by: "Forvo", levels: ["A1", "C1"], url: "https://forvo.com/languages/de/", blurb: "Native speakers pronouncing words.", use: "When the app's voice sounds odd, check here." },
  { id: "deepl", kind: "tool", title: "DeepL", by: "DeepL", levels: ["A1", "C1"], url: "https://www.deepl.com/translator", blurb: "The best German translator. Good for checking what you wrote.", use: "Write it yourself first, then compare." },
  { id: "language-reactor", kind: "tool", title: "Language Reactor", by: "Language Reactor", levels: ["A2", "C1"], url: "https://www.languagereactor.com", blurb: "Browser add-on: German and English subtitles at once on Netflix and YouTube, with click-to-translate.", use: "Makes any show a lesson." },
  { id: "anki", kind: "tool", title: "Anki", by: "Anki", levels: ["A1", "C1"], url: "https://apps.ankiweb.net", blurb: "Free flashcards with spaced repetition.", use: "Add sentences from your conversations, not single words." },
];

export const mediaById = new Map(MEDIA.map(m => [m.id, m]));

const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const idx = l => LEVELS.indexOf(l);

/** Does an item suit a level? */
export const fitsLevel = (m, level) => !level || (idx(m.levels[0]) <= idx(level) && idx(level) <= idx(m.levels[1]));

/** A YouTube playlist embed (privacy-enhanced domain). */
export const ytEmbed = list => `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&rel=0`;

/** A YouTube search for a song (no embed: we don't pick a video for the artist). */
export const songSearch = (artist, title) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title}`)}`;
