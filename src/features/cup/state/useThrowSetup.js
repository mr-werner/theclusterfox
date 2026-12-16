import { useState } from "react";

// Where you stand, bounce shot on or off, and whether the how-to-throw
// guide is open (it opens by itself the first time).
const GUIDE_KEY = "cupfox-guide-seen-v1";

export function useThrowSetup() {
  const [stand, setStand] = useState(0);
  const [bounce, setBounce] = useState(false);
  const [guide, setGuide] = useState(() => {
    try {
      return !window.localStorage.getItem(GUIDE_KEY);
    } catch {
      return false;
    }
  });
  const closeGuide = () => {
    setGuide(false);
    try {
      window.localStorage.setItem(GUIDE_KEY, "1");
    } catch {
      // fine
    }
  };
  return { stand, setStand, bounce, setBounce, guide, openGuide: () => setGuide(true), closeGuide };
}
