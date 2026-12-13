import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BellRing, ClipboardCheck, Cloud, CloudOff, HardDrive, Library, LoaderCircle, MapPin, Play, Sun, X } from "lucide-react";

import AppBar from "../../components/AppBar";
import Stretch from "../../components/icons/Stretch";
import { useAuth } from "../../context/AuthContext";
import { withNext } from "../../lib/redirect";
import { areaById } from "./data/areas";
import { checkById } from "./data/checks";
import { movesById } from "./data/moves";
import { routineFor, toIsoDay } from "./model/routine";
import { useLimberData } from "./state/useLimberData";
import TodayTab from "./components/TodayTab";
import AreasTab from "./components/AreasTab";
import MovesTab from "./components/MovesTab";
import ChecksTab from "./components/ChecksTab";
import Player from "./components/Player";
import "./limber.css";
import "./identity.css";

const TABS = [
  { id: "today", name: "Today", icon: Sun },
  { id: "areas", name: "Areas", icon: MapPin },
  { id: "moves", name: "Moves", icon: Library },
  { id: "checks", name: "Checks", icon: ClipboardCheck },
];

function SyncNote({ status, signedIn }) {
  if (!signedIn) {
    return (
      <p className="lb-sync">
        <HardDrive size={14} aria-hidden="true" /> Saved on this device. <Link to={withNext("/login", "/limber")}>Log in</Link> to keep it on every device.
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
    <p className="lb-sync" aria-live="polite">
      {icon} {text}
    </p>
  );
}

// A spine that eases from a slump to upright as the page opens.
const SPINE = Array.from({ length: 15 }, (_, i) => Math.round(Math.sin((i / 14) * Math.PI) * 26));
function Spine() {
  return (
    <div className="lb-spine" aria-hidden="true">
      {SPINE.map((x, i) => (
        <i key={i} style={{ "--x": `${x}px`, "--i": i }} />
      ))}
    </div>
  );
}

// While the page is open, nudges you to get up every so often.
function useDeskBreaks(every) {
  const [due, setDue] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!every) return undefined;
    const id = window.setTimeout(() => {
      setDue(true);
      try {
        if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
          new Notification("Time for a desk break", { body: "Two minutes of LimberFox to undo some sitting.", tag: "limberfox-break" });
        }
      } catch {
        /* notifications unavailable */
      }
    }, every * 60000);
    return () => window.clearTimeout(id);
  }, [every, round]);
  const reset = useCallback(() => {
    setDue(false);
    setRound(r => r + 1);
  }, []);
  return { due: Boolean(every) && due, reset };
}

export default function LimberPage() {
  const store = useLimberData();
  const { data, syncStatus, setPrefs, logRoutine } = store;
  const { isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const today = toIsoDay(new Date());
  const breaks = useDeskBreaks(data.prefs.breakEvery);

  const requested = params.get("tab");
  const tab = TABS.some(t => t.id === requested) ? requested : "today";
  const areaId = areaById.has(params.get("area")) ? params.get("area") : null;
  const moveId = movesById.has(params.get("move")) ? params.get("move") : null;
  const checkId = checkById.has(params.get("check")) ? params.get("check") : null;
  const playId = params.get("play");
  const routine = useMemo(() => (playId ? routineFor(playId, data.prefs, today) : null), [playId, data.prefs, today]);

  const go = (next, opts) => {
    setParams(next, opts);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openTab = id => go(id === "today" ? {} : { tab: id });
  const openArea = id => go(id ? { tab: "areas", area: id } : { tab: "areas" });
  const openCheck = id => setParams(id ? { tab: "checks", check: id } : { tab: "checks" }, { replace: true });
  const play = id => {
    breaks.reset();
    setParams(p => {
      const n = new URLSearchParams(p);
      n.set("play", id);
      return n;
    });
  };
  const closePlayer = useCallback(() => {
    setParams(p => {
      const n = new URLSearchParams(p);
      n.delete("play");
      return n;
    }, { replace: true });
  }, [setParams]);
  const finished = useCallback(() => {
    if (routine) logRoutine(today, routine.id, routine.minutes);
  }, [routine, logRoutine, today]);

  const planTitle = areaId ? `Mobility: ${areaById.get(areaId).name.toLowerCase()}` : "Mobility routine";
  const planHref = areaId ? `/limber?play=area:${areaId}` : "/limber?play=today";

  return (
    <main className="lb">
      <AppBar appId="limberfox" planTitle={planTitle} planHref={planHref} />
      <div className="lb-shell">
        <header className="lb-hero">
          <Spine />
          <div className="lb-logo" aria-hidden="true">
            <Stretch size={30} />
          </div>
          <div>
            <p className="lb-eyebrow">LimberFox</p>
            <h1>
              Undo the <em>chair.</em>
            </h1>
            <p className="lb-lede">Short daily routines that open up what sitting tightens and wake up what it switches off.</p>
            <SyncNote status={syncStatus} signedIn={isAuthenticated} />
          </div>
        </header>

        {breaks.due && !routine && (
          <div className="lb-break-due" role="status">
            <BellRing size={18} aria-hidden="true" />
            <p>
              <strong>Time to get up.</strong> You've been sitting a while. A few minutes on your feet undoes a lot of it.
            </p>
            <button type="button" className="lb-btn is-primary" onClick={() => play("preset:desk-stand")}>
              <Play size={16} aria-hidden="true" /> Stand-up reset
            </button>
            <button type="button" className="lb-icon-btn" onClick={breaks.reset} aria-label="Not now">
              <X size={18} />
            </button>
          </div>
        )}

        <nav className="lb-tabs" aria-label="LimberFox">
          {TABS.map(t => (
            <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} onClick={() => openTab(t.id)}>
              <t.icon size={17} aria-hidden="true" />
              {t.name}
            </button>
          ))}
        </nav>

        {tab === "today" && <TodayTab store={store} today={today} onPlay={play} onOpenArea={openArea} />}
        {tab === "areas" && <AreasTab store={store} areaId={areaId} onOpenArea={openArea} onPlay={play} onOpenCheck={id => go({ tab: "checks", check: id })} />}
        {tab === "moves" && <MovesTab openId={moveId} onOpen={id => setParams(id ? { tab: "moves", move: id } : { tab: "moves" }, { replace: true })} />}
        {tab === "checks" && <ChecksTab store={store} today={today} openId={checkId} onOpen={openCheck} />}

        <p className="lb-credit">
          LimberFox is general guidance for everyday stiffness, not medical advice or a diagnosis. Move within a comfortable range, stop if something hurts, numbs or tingles, and
          see a doctor or physiotherapist about pain that's sharp, spreading, getting worse or follows an injury.
        </p>
      </div>

      {routine && (
        <Player
          key={routine.id}
          routine={routine}
          sound={data.prefs.sound}
          onSound={() => setPrefs({ sound: !data.prefs.sound })}
          onClose={closePlayer}
          onFinish={finished}
        />
      )}
    </main>
  );
}
