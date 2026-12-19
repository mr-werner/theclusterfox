// WitFox: every number and option the game uses, in one place. Change
// scoring or the timer choices here; the rules (game.js), the server and the
// screens all read from this file. Avatars and colors are the same fox set
// The Impostor Answer uses, so a player looks the same in both games.

export { AVATARS, COLORS } from "../../impostor/model/config.js";

/**
 * Points, before the round's multiplier (round 1 ×1, round 2 ×2, …, and the
 * finale one more than the last head-to-head round).
 */
export const SCORING = {
  vote: 100, // every vote your answer gets
  win: 100, // more votes than the other answer
  sweep: 150, // on top of the win: every voter picked you (2+ voters)
  byDefault: 100, // the other player didn't answer
  jinx: 0, // both typed the same answer: nobody scores
};

export const PLAYERS = { min: 3, max: 10, ideal: [4, 8] };

// 0 always means "unlimited" / "the host moves it on".
export const OPTIONS = {
  rounds: [1, 2, 3],
  answerSec: [60, 90, 120, 180, 0],
  voteSec: [10, 20, 30, 0],
  revealSec: [6, 9, 12, 0],
  ageGroup: ["family", "grownups"],
  customPrompts: ["off", "mix", "only"],
};

export const AGE_GROUPS = {
  family: { name: "Family", blurb: "All ages", maxMinAge: 10 },
  grownups: { name: "Grown-ups", blurb: "Teens and up, cheeky not crude", maxMinAge: 13 },
};

export const DEFAULT_SETTINGS = {
  rounds: 2,
  finale: true,
  answerSec: 90,
  voteSec: 20,
  revealSec: 9,
  ageGroup: "family",
  customPrompts: "off",
};

export const TIMING = {
  introMs: 4000, // the "Round 2, points ×2" card before answering
  finaleAnswerSec: 60, // the finale's one prompt gets a shorter clock (when timed)
  scoresMs: 12000, // the leaderboard between rounds (when reveals are timed)
  graceMs: 1500, // a tap that lands just after the clock hits zero still counts
};

export const PRESENCE = {
  seenEveryMs: 8000, // how often a polling phone marks itself as here
  connectedMs: 20000, // seen this recently = connected
  hostAwayMs: 60000, // host gone this long: hosting moves to someone who's here
};

export const LIMITS = { name: 16, answer: 80, prompt: 140, customPrompts: 80 };
