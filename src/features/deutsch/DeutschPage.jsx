import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AudioLines, BookA, BookType, Blocks, CircleX, Cloud, CloudOff, Compass, HardDrive, Headphones, House, Languages, LayoutGrid, LoaderCircle, MessagesSquare, Route, Shapes, Sprout, SpellCheck, Tv, Volume2, VolumeX } from "lucide-react";

import AppBar from "../../components/AppBar";
import { useAuth } from "../../context/AuthContext";
import { withNext } from "../../lib/redirect";
import { useDeutschData } from "./state/useDeutschData";
import { unitsById, LEVELS } from "./data/path";
import { currentLevel, levelProgress } from "./model/progress";
import { onSpeechTrouble, speechTrouble, toIsoDay } from "./model/speech";
import { streak } from "./state/deutschStore";
import TodayTab from "./components/TodayTab";
import PathTab from "./components/PathTab";
import PracticeTab from "./components/PracticeTab";
import WordsTab from "./components/WordsTab";
import SoundsTab from "./components/SoundsTab";
import AudioTab from "./components/AudioTab";
import ExercisesTab from "./components/ExercisesTab";
import ThemesTab from "./components/ThemesTab";
import MissedTab from "./components/MissedTab";
import RootsTab from "./components/RootsTab";
import PlanTab from "./components/PlanTab";
import ConversationsTab from "./components/ConversationsTab";
import MediaTab from "./components/MediaTab";
import EndingsTab from "./components/EndingsTab";
import VerbsTab from "./components/VerbsTab";
import { planLevel } from "./model/plan";
import { DeutschItems, DeutschPrefs } from "./state/exercise";
import "./deutsch.css";
import "./identity.css";

const TABS = [
  { id: "today", name: "Heute", en: "Today", icon: House },
  { id: "fahrplan", name: "Fahrplan", en: "Your plan and the road to fluency", icon: Compass },
  { id: "path", name: "Pfad", en: "Path", icon: Route },
  { id: "gespraeche", name: "Gespräche", en: "Conversations by place", icon: MessagesSquare },
  { id: "medien", name: "Medien", en: "YouTube, podcasts, news, shows, music, books", icon: Tv },
  { id: "ueben", name: "Üben", en: "All exercises", icon: LayoutGrid },
  { id: "cases", name: "Fälle", en: "Cases", icon: Shapes },
  { id: "themen", name: "Themen", en: "Topics", icon: Blocks },
  { id: "words", name: "Wörter", en: "Words", icon: BookA },
  { id: "verben", name: "Verben", en: "Every verb: meaning, forms, haben or sein", icon: BookType },
  { id: "endungen", name: "Endungen", en: "Gender from the ending", icon: SpellCheck },
  { id: "wurzeln", name: "Wurzeln", en: "Roots & prefixes", icon: Sprout },
  { id: "sounds", name: "Laute", en: "Sounds", icon: AudioLines },
  { id: "fehler", name: "Fehler", en: "Missed questions", icon: CircleX },
  { id: "audio", name: "Audio", en: "Language Transfer", icon: Headphones },
];

function SyncNote({ status, signedIn }) {
  if (!signedIn) {
    return (
      <p className="df-sync">
        <HardDrive size={14} aria-hidden="true" /> Saved on this device. <Link to={withNext("/login", "/deutsch")}>Log in</Link> to keep your progress everywhere.
      </p>
    );
  }
  const states = {
    syncing: [<LoaderCircle key="i" size={14} className="spin" />, "Syncing…"],
    synced: [<Cloud key="i" size={14} />, "Synced to your account"],
    unavailable: [<HardDrive key="i" size={14} />, "Saved on this device. Account sync isn't switched on yet."],
    error: [<CloudOff key="i" size={14} />, "Couldn't sync right now. Saved on this device."],
    local: [<HardDrive key="i" size={14} />, "Saved on this device"],
  };
  const [icon, text] = states[status] ?? states.local;
  return (
    <p className="df-sync" aria-live="polite">
      {icon} {text}
    </p>
  );
}

function phoneKind() {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return "other";
}

const VOICE_HELP = {
  android: "On Android, open Settings, search for \"Text-to-speech\", pick Google as the engine, and under its settings install the German voice data. Media volume (not ringer volume) needs to be up too.",
  ios: "On iPhone, flip the ring/silent switch off, then check Settings › Accessibility › Spoken Content › Voices › German.",
  other: "Check your computer's sound, and that a German voice is installed in its speech settings. Chrome, Edge and Safari read German aloud.",
};

/** Shows up when a word couldn't be read aloud, with how to fix it. */
function SpeechNotice() {
  const [trouble, setTrouble] = useState(speechTrouble);
  const [hidden, setHidden] = useState(null);
  useEffect(() => onSpeechTrouble(setTrouble), []);
  if (!trouble || hidden === trouble) return null;
  const kind = phoneKind();
  const lead = trouble === "none" ? "This browser can't read German aloud." : "Your device's German voice didn't play.";
  const fix = trouble === "none" && kind === "android" ? "Open DeutschFuchs in Chrome." : VOICE_HELP[kind];
  return (
    <div className="df-speech-notice" role="status">
      <VolumeX size={18} aria-hidden="true" />
      <p>
        <b>{lead}</b> {fix}
      </p>
      <button type="button" className="df-link" onClick={() => setHidden(trouble)}>
        OK
      </button>
    </div>
  );
}

export default function DeutschPage() {
  const store = useDeutschData();
  const { data, syncStatus } = store;
  const { isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const today = toIsoDay(new Date());

  const requested = params.get("tab");
  const unitId = params.get("unit");
  const toolId = params.get("tool");
  const themeId = params.get("theme");
  const rootId = params.get("root");
  const prefixId = params.get("prefix");
  const convoId = params.get("convo");
  const mediaId = params.get("media");
  const verbId = params.get("verb");
  const tab = TABS.some(t => t.id === requested) ? requested : unitId ? "path" : toolId ? "ueben" : themeId ? "themen" : rootId || prefixId ? "wurzeln" : convoId ? "gespraeche" : mediaId ? "medien" : verbId ? "verben" : "today";
  const lvlParam = params.get("lvl");
  const exLevel = LEVELS.some(l => l.id === lvlParam) ? lvlParam : null;
  const progress = levelProgress(data);
  const levelParam = params.get("level");
  const level = LEVELS.some(l => l.id === levelParam) ? levelParam : unitsById.get(unitId)?.level ?? currentLevel(progress).id;

  const go = (next, replace = false) => {
    setParams(next, { replace });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Practice started from Today, Words or Sounds runs in the Cases tab.
  const [preset, setPreset] = useState(null);
  const openTab = id => {
    setPreset(null);
    go(id === "today" ? {} : { tab: id });
  };
  const openUnit = id => go({ tab: "path", unit: id });
  const exParams = (tool, lvl) => ({ tab: "ueben", ...(tool ? { tool } : {}), ...(lvl ? { lvl } : {}) });
  const openTool = (id, lvl = exLevel) => go(exParams(id, lvl));
  const setExLevel = lvl => go(exParams(null, lvl), true);
  const prefsValue = useMemo(() => ({ prefs: data.prefs, setPrefs: store.setPrefs }), [data.prefs, store.setPrefs]);
  const { setOff, setStar } = store;
  const itemsValue = useMemo(
    () => ({ off: data.off, missed: data.missed, star: data.star, setOff: (ids, isOff) => setOff(ids, isOff, today), setStar: (ids, on) => setStar(ids, on, today) }),
    [data.off, data.missed, data.star, setOff, setStar, today],
  );
  const missedCount = Object.keys(data.missed).length;
  const openLevel = id => go({ tab: "path", level: id });
  const openTheme = ({ theme, group, view }) =>
    go({ tab: "themen", ...(theme ? { theme } : {}), ...(theme && group ? { group } : {}), ...(theme && view && view !== "words" ? { view } : {}) });
  const openRoots = ({ root, prefix, view }) =>
    go({ tab: "wurzeln", ...(root ? { root } : {}), ...(prefix ? { prefix } : {}), ...(view && view !== "families" ? { view } : {}) });
  const practice = (drill, title, tool) => {
    setPreset({ drill, title, tool, n: Date.now() });
    go({ tab: "cases" });
  };
  const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
  const openConvos = ({ convo, place, level: lvl }) => go(clean({ tab: "gespraeche", convo, place, level: lvl }));
  const openMedia = ({ media, kind, level: lvl }) => go(clean({ tab: "medien", media, kind, level: lvl }));
  // A step of the daily plan opens the right place.
  const runStep = s => {
    if (!s) return;
    if (s.practice) practice(s.practice, s.title, s.tool);
    else if (s.tool) openTool(s.tool, planLevel(data));
    else if (s.convo) openConvos({ convo: s.convo });
    else if (s.media) openMedia({ media: s.media, level: planLevel(data) });
    else if (s.tab === "path" && s.unit) openUnit(s.unit);
    else if (s.tab) go(clean({ tab: s.tab, section: s.section }));
  };

  // On a phone the tab row scrolls sideways: keep the open tab in view.
  useEffect(() => {
    const nav = document.querySelector(".df-tabs");
    const on = nav?.querySelector('[aria-current="page"]');
    if (nav && on && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [tab]);

  const days = streak(data.days, today);
  const linked = unitId ? unitsById.get(unitId) : null;
  const planTitle = linked ? `German: ${linked.title}` : "German practice";
  const planHref = linked ? `/deutsch?tab=path&unit=${encodeURIComponent(linked.id)}` : "/deutsch";

  return (
    <DeutschPrefs.Provider value={prefsValue}>
    <DeutschItems.Provider value={itemsValue}>
    <main className="df">
      <AppBar appId="deutschfox" planTitle={planTitle} planHref={planHref} />
      <div className="df-shell">
        <header className={`df-hero ${tab === "today" ? "" : "is-compact"}`}>
          <div className="df-flag" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="df-logo" aria-hidden="true">
            <Languages size={28} />
          </div>
          <div className="df-hero-text">
            <p className="df-eyebrow">DeutschFuchs</p>
            <h1>
              Deutsch, <em>von Grund auf.</em>
            </h1>
            <p className="df-lede">German from the ground up: A1 to C1, cases until they're automatic, every noun with its gender.</p>
            <SyncNote status={syncStatus} signedIn={isAuthenticated} />
          </div>
          <div className="df-hero-stats">
            <span>
              <b>{currentLevel(progress).id}</b>
              <small>level</small>
            </span>
            <span>
              <b>{days}</b>
              <small>day streak</small>
            </span>
            <span>
              <b>{data.lt.track}</b>
              <small>LT track</small>
            </span>
            <button
              type="button"
              className="df-icon-btn"
              onClick={() => store.setPrefs({ speak: !data.prefs.speak })}
              aria-pressed={data.prefs.speak}
              title={data.prefs.speak ? "Reading answers aloud. Click to mute." : "Muted. Click to read answers aloud."}
            >
              {data.prefs.speak ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
        </header>

        <nav className="df-tabs" aria-label="DeutschFuchs sections">
          {TABS.map(t => (
            <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => openTab(t.id)} title={t.en}>
              <t.icon size={17} aria-hidden="true" />
              <span>{t.name}</span>
              {t.id === "fehler" && missedCount > 0 && <small className="df-tab-count">{missedCount}</small>}
            </button>
          ))}
        </nav>

        {tab === "today" && (
          <TodayTab data={data} store={store} today={today} onStep={runStep} onMissed={() => openTab("fehler")} onOpenUnit={openUnit} onOpenLevel={openLevel} onPractice={practice} onGo={openTab} onTool={openTool} />
        )}
        {tab === "fahrplan" && <PlanTab data={data} store={store} today={today} section={params.get("section")} onStep={runStep} onMedia={id => openMedia({ media: id })} />}
        {tab === "gespraeche" && <ConversationsTab data={data} store={store} today={today} convoId={convoId} placeId={params.get("place")} level={LEVELS.some(l => l.id === levelParam) ? levelParam : null} onOpen={openConvos} />}
        {tab === "medien" && (
          <MediaTab key={mediaId ?? "all"} data={data} store={store} today={today} level={levelParam === "all" || (mediaId && !levelParam) ? null : LEVELS.some(l => l.id === levelParam) ? levelParam : planLevel(data)} kind={params.get("kind")} focusId={mediaId} onOpen={openMedia} onGo={openTab} />
        )}
        {tab === "endungen" && <EndingsTab view={params.get("view")} onView={v => go({ tab: "endungen", ...(v === "long" ? { view: v } : {}) }, true)} onPractice={practice} />}
        {tab === "path" && <PathTab store={store} today={today} level={level} unitId={unitId} onOpenLevel={openLevel} onOpenUnit={openUnit} onMissed={() => openTab("fehler")} />}
        {tab === "ueben" && <ExercisesTab store={store} today={today} toolId={toolId} level={exLevel} onOpen={openTool} onLevel={setExLevel} />}
        {tab === "cases" && <PracticeTab key={preset?.n ?? "free"} store={store} today={today} preset={preset} onClearPreset={() => setPreset(null)} />}
        {tab === "themen" && (
          <ThemesTab data={data} store={store} today={today} themeId={themeId} groupId={params.get("group")} view={params.get("view")} onOpen={openTheme} onPractice={practice} />
        )}
        {tab === "words" && <WordsTab data={data} onPractice={practice} onTheme={id => openTheme({ theme: id })} />}
        {tab === "verben" && <VerbsTab verbId={verbId} onOpen={v => setParams(v ? { tab: "verben", verb: v } : { tab: "verben" }, { replace: Boolean(verbId && v) })} onPractice={practice} />}
        {tab === "wurzeln" && <RootsTab rootId={rootId} prefixId={prefixId} view={params.get("view")} onOpen={openRoots} onPractice={practice} />}
        {tab === "sounds" && <SoundsTab data={data} store={store} today={today} onPractice={practice} />}
        {tab === "fehler" && <MissedTab store={store} today={today} onTool={openTool} onUnit={openUnit} onTheme={id => openTheme({ theme: id, view: "karten" })} />}
        {tab === "audio" && <AudioTab data={data} today={today} markTrack={store.markTrack} goToTrack={store.goToTrack} />}

        <SpeechNotice />

        <p className="df-credit">
          Audio: <a href="https://www.languagetransfer.org/courses#german" target="_blank" rel="noreferrer">Language Transfer</a>, played from its official channels. Lessons, word list and drills are DeutschFuchs's own. Pronunciation uses your device's German voice.
        </p>
      </div>
    </main>
    </DeutschItems.Provider>
    </DeutschPrefs.Provider>
  );
}
