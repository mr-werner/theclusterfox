// The Impostor Answer: every number and option the game uses, in one place.
// Change scoring or the timer choices here; the rules (game.js), the server
// and the screens all read from this file.

/** Points for a round. "Eligible" voters are the players who were not an impostor. */
export const SCORING = {
  correctVote: 100, // a non-impostor votes for an impostor
  wrongVote: 0, // a non-impostor votes for someone innocent (or doesn't vote)
  impostorEscapes: 150, // an impostor gets votes from fewer than half the eligible voters
  impostorNoVotes: 50, // added on top when an impostor gets no votes at all
  impostorCaught: 0, // an impostor gets votes from half or more of the eligible voters
};

export const PLAYERS = { min: 3, max: 12, ideal: [4, 8] };

// 0 always means "unlimited" / "off".
export const OPTIONS = {
  rounds: [5, 10, 15, 20, 0],
  answerSec: [15, 30, 45, 60, 0],
  discussSec: [30, 60, 90, 120, 0],
  voteSec: [15, 30, 60, 0],
  autoNextSec: [0, 10, 20, 30],
  difficulty: ["easy", "medium", "hard", "mixed"],
  ageGroup: ["kids", "family", "teens", "adults"],
  customQuestions: ["off", "mix", "only"],
};

export const DIFFICULTY_INFO = {
  easy: { name: "Easy", blurb: "The two questions are noticeably different." },
  medium: { name: "Medium", blurb: "The questions overlap a lot." },
  hard: { name: "Hard", blurb: "Very similar questions with a subtle twist." },
  mixed: { name: "Mixed", blurb: "A random difficulty every round." },
};

// maxMinAge: the oldest "minimum age" a question can have and still be asked.
export const AGE_GROUPS = {
  kids: { name: "Kids", blurb: "Ages 7+", maxMinAge: 7 },
  family: { name: "Family", blurb: "All ages", maxMinAge: 10 },
  teens: { name: "Teens", blurb: "Ages 13+", maxMinAge: 13 },
  adults: { name: "Adults", blurb: "Ages 18+, smarter not cruder", maxMinAge: 18 },
};

// A mode is a recipe: how many impostors, whether they're told, and whether
// they get a related question or only a peek at other answers.
export const MODES = {
  classic: {
    name: "Classic",
    blurb: "One player gets a different question and doesn't know it.",
    impostors: 1,
    knows: false,
    gets: "question",
    minPlayers: 3,
  },
  double: {
    name: "Double Impostor",
    blurb: "Two players get the other question. Neither knows who the other one is.",
    impostors: 2,
    knows: false,
    gets: "question",
    minPlayers: 6,
  },
  undercover: {
    name: "Undercover",
    blurb: "The impostor knows it, gets only a related hint, and has to bluff.",
    impostors: 1,
    knows: true,
    gets: "question",
    minPlayers: 3,
  },
  noquestion: {
    name: "No Question",
    blurb: "The impostor gets no question. They watch the first few answers come in live and make one up.",
    impostors: 1,
    knows: true,
    gets: "answers",
    minPlayers: 4,
  },
  custom: {
    name: "Custom",
    blurb: "Pick how many impostors, whether they know, and what they get.",
    minPlayers: 3,
  },
};

export const DEFAULT_SETTINGS = {
  mode: "classic",
  rounds: 10,
  answerSec: 45,
  discussSec: 60,
  voteSec: 30,
  autoNextSec: 0,
  difficulty: "medium",
  categories: ["random"],
  ageGroup: "family",
  customQuestions: "off",
  custom: { impostors: 1, knows: false, gets: "question" },
};

export const TIMING = {
  dealMs: 3500, // the "dealing the questions" moment before answering
  revealMs: 6500, // how long the results reveal animation runs
  graceMs: 1500, // a tap that lands just after the clock hits zero still counts
  impostorPeekSec: 25, // No Question mode: time to answer after peeking
  peekCount: 3, // No Question mode: how many answers the impostor sees, live as they arrive
};

export const PRESENCE = {
  seenEveryMs: 8000, // how often a polling phone marks itself as here
  connectedMs: 20000, // seen this recently = connected
  hostAwayMs: 60000, // host gone this long: hosting moves to someone who's here
};

export const LIMITS = { name: 16, answer: 60, question: 120, customPairs: 60 };

export const AVATARS = [
  { id: "sleuth", name: "Sleuth" },
  { id: "shades", name: "Shades" },
  { id: "mustache", name: "Mustache" },
  { id: "monocle", name: "Monocle" },
  { id: "tophat", name: "Top hat" },
  { id: "beret", name: "Beret" },
  { id: "bow", name: "Bow" },
  { id: "cap", name: "Cap" },
  { id: "crown", name: "Crown" },
  { id: "headphones", name: "Headphones" },
  { id: "eyepatch", name: "Eye patch" },
  { id: "mask", name: "Masquerade" },
];

export const COLORS = [
  { id: "ember", hex: "#ff7a3d" },
  { id: "ruby", hex: "#ef4565" },
  { id: "rose", hex: "#ff8fc7" },
  { id: "violet", hex: "#a06bff" },
  { id: "indigo", hex: "#5b7cff" },
  { id: "sky", hex: "#3cc4ff" },
  { id: "teal", hex: "#22c9a6" },
  { id: "lime", hex: "#8bd63b" },
  { id: "sun", hex: "#ffc933" },
  { id: "sand", hex: "#d9a870" },
  { id: "slate", hex: "#8a94a8" },
  { id: "snow", hex: "#eef0f6" },
];
