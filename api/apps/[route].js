// One function for the apps whose server side is small, so the site stays
// within the Vercel plan's function limit (12 on Hobby). Each app's
// endpoints live in its own folder as _files (Vercel skips those).
//
//   /api/apps/books?q=&page=&lang= BookFox: search all of Project Gutenberg
//   /api/apps/book?id=            BookFox: one book, with its summary
//   /api/apps/standard            BookFox: newest from Standard Ebooks
//   /api/apps/book-text?id=&part= BookFox: a book's text, ready to read
//   /api/apps/food-search?q=      F4T (also answers at /api/f4t/food-search)
//   /api/apps/fishbowl            Fishbowl: live game rooms (GET to watch, POST to play)
//   /api/apps/cup                 CupFox: live cup pong games (GET to watch, POST to throw)
//   /api/apps/hoop                HoopFox: one-minute shootout challenges (GET to watch, POST to shoot)
//   /api/apps/bowl                BowlFox: bowling with friends, with chat (GET to watch, POST to bowl)
//   /api/apps/putt                PuttFox: mini golf with friends, with chat (GET to watch, POST to putt)
//   /api/apps/impostor            The Impostor Answer: party game rooms (GET to watch, POST to play)
//   /api/apps/wit                 WitFox: head-to-head answer rooms (GET to watch, POST to play)
//   /api/apps/crib      (POST)    CribFox: pairs a baby monitor phone with a viewer
//   /api/apps/overpass  (POST)    OpenStreetMap data for every app, when the
//                                 browser can't reach Overpass itself

import { book, bookText, books, standard } from "../book/_books.js";
import foodSearch from "../f4t/_food-search.js";
import overpass from "./_overpass.js";
import fishbowl from "./_fishbowl.js";
import crib from "./_crib.js";
import cup from "./_cup.js";
import hoop from "./_hoop.js";
import bowl from "./_bowl.js";
import putt from "./_putt.js";
import impostor from "./_impostor.js";
import wit from "./_wit.js";

const ROUTES = { books, book, standard, "book-text": bookText, "food-search": foodSearch, overpass, fishbowl, crib, cup, hoop, bowl, putt, impostor, wit };

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  const route = ROUTES[req.query.route];
  if (!route) return res.status(404).json({ error: "Not found" });
  try {
    return await route(req, res);
  } catch (error) {
    console.error(`/api/apps/${req.query.route}:`, error);
    if (req.query.route === "crib") return res.status(502).json({ error: "The server hiccuped. Trying again…" });
    if (req.query.route === "cup" || req.query.route === "hoop" || req.query.route === "bowl" || req.query.route === "putt") return res.status(502).json({ error: "The game server hiccuped. Try again in a moment." });
    if (req.query.route === "fishbowl" || req.query.route === "impostor" || req.query.route === "wit") return res.status(502).json({ error: "The game server hiccuped. Try again in a moment." });
    return res.status(502).json({ error: "The book source didn't answer. Try again in a moment." });
  }
}
