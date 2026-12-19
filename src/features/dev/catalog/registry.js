import * as loaders from "./loaders.js";

// The apps with a "see everything" catalog in the developer area. LiftFox
// has its own view (with the animated demos); the rest use the generic list.
export const CATALOGS = [
  { appId: "liftfox", what: "Every exercise with its animated demo, steps and tips", custom: true },
  { appId: "cookfox", what: "Every recipe, by meal", load: loaders.cookfox },
  { appId: "growfox", what: "Every plant with its care schedule", load: loaders.growfox },
  { appId: "medicfox", what: "Skill sheets, study topics and every practice question with answers", load: loaders.medicfox },
  { appId: "flyfox", what: "Study topics and every test question with answers", load: loaders.flyfox },
  { appId: "calmfox", what: "Every session and how it opens", load: loaders.calmfox },
  { appId: "toolfox", what: "Every builder, calculator and reference table", load: loaders.toolfox },
  { appId: "bodyfox", what: "Every body part write-up", load: loaders.bodyfox },
  { appId: "leapfox", what: "Every jump drill and the sports and events it plans for", load: loaders.leapfox },
  { appId: "limberfox", what: "Every mobility move, problem area and self-check", load: loaders.limberfox },
  { appId: "deutschfox", what: "Every path unit with its questions, every noun by gender, the sound shifts, the root verb families and prefixes, word-order sentences, reading texts, gender endings, conversations by place and the media library", load: loaders.deutschfox },
  { appId: "impostor", what: "Every question pair, by topic, with its difficulty and age", load: loaders.impostor },
  { appId: "witfox", what: "Every prompt, by topic, with its age group", load: loaders.witfox },
  { appId: "readyfox", what: "Every job, its fitness test minimums and the official sources", load: loaders.readyfox },
];

export const catalogFor = appId => CATALOGS.find(c => c.appId === appId) ?? null;
