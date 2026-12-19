// What each app contains, flattened into one shape for the catalog view:
//   { groups: [{ title, items: [{ id, title, meta, text, list, choices, href }] }] }
// Each loader imports the app's own data on demand, so the developer area
// stays light until a catalog is opened. Imports use `* as`, so an app that
// renames an export shows an empty catalog instead of breaking the build.

const groupBy = (items, keyOf, titleOf = k => k) => {
  const map = new Map();
  for (const item of items) {
    const key = keyOf(item) ?? "Other";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return [...map].map(([key, list]) => ({ title: titleOf(key), items: list }));
};

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export async function cookfox() {
  // recipes.js already includes the extra and world collections.
  const { recipes = [] } = await import("../../cook/data/recipes.js");
  const items = recipes.map(r => ({
    id: r.id,
    title: r.title,
    meta: [r.cuisine, r.difficulty && cap(r.difficulty), r.time?.total && `${r.time.total} min`, r.servings && `serves ${r.servings}`]
      .filter(Boolean)
      .join(" · "),
    text: r.description,
    tags: [...(r.meals ?? []), ...(r.tags ?? [])],
    group: (r.meals ?? ["other"])[0],
    href: `/cook?r=${encodeURIComponent(r.id)}`,
  }));
  return { groups: groupBy(items, i => i.group, k => cap(k)) };
}

export async function growfox() {
  const { ALL_PLANTS = [], ALL_TYPES = [] } = await import("../../grow/data/plants.js");
  const typeName = new Map(ALL_TYPES.map(t => [t.id, t.name]));
  const items = ALL_PLANTS.map(p => ({
    id: p.id,
    title: p.name,
    meta: [p.latin, p.size, p.spacing && `space ${p.spacing}`, p.days && `${p.days} days`].filter(Boolean).join(" · "),
    text: p.tip,
    list: (p.care ?? []).map(c => (typeof c === "string" ? c : `${cap(c.kind)} ${c.freq}${c.note ? `: ${c.note}` : ""}`)),
    tags: p.tags,
    group: p.type,
  }));
  return { groups: groupBy(items, i => i.group, k => typeName.get(k) ?? cap(k)) };
}

export async function medicfox() {
  const [q, s, k] = await Promise.all([
    import("../../medic/data/questions.js"),
    import("../../medic/data/skills.js"),
    import("../../medic/data/knowledge.js"),
  ]);
  const skills = (s.SKILLS ?? []).map(x => ({
    id: `skill-${x.id}`,
    title: x.name,
    meta: [x.min?.toUpperCase(), x.minutes && `${x.minutes} min`, x.steps && `${x.steps.length} steps`].filter(Boolean).join(" · "),
    text: x.intro,
    list: (x.steps ?? []).map(step => step.label).filter(Boolean),
  }));
  const topics = (k.TOPICS ?? []).map(t => ({
    id: `topic-${t.id}`,
    title: t.title,
    meta: t.min?.toUpperCase(),
    text: t.summary,
    // A point is plain text, or { min, t } when only some levels learn it.
    list: (t.points ?? []).map(pt => (typeof pt === "string" ? pt : `${pt.min ? `[${pt.min.toUpperCase()}+] ` : ""}${pt.t}`)),
  }));
  const questions = (q.QUESTIONS ?? []).map(x => ({
    id: `q-${x.id}`,
    title: x.text,
    meta: [x.min?.toUpperCase(), x.topic].filter(Boolean).join(" · "),
    choices: { options: x.choices, answer: x.answer, why: x.why },
  }));
  return {
    groups: [
      { title: "Skill sheets", items: skills },
      { title: "Study topics", items: topics },
      { title: "Practice questions", items: questions },
    ],
  };
}

export async function flyfox() {
  const [q, t] = await Promise.all([import("../../fly/data/questions.js"), import("../../fly/data/topics.js")]);
  const topics = (t.TOPICS ?? []).map(x => ({
    id: `topic-${x.id}`,
    title: x.title,
    meta: (x.exams ?? []).join(", ").toUpperCase(),
    list: (x.sections ?? []).map(sec => sec.h).filter(Boolean),
  }));
  const questions = (q.QUESTIONS ?? []).map(x => ({
    id: `q-${x.id}`,
    title: x.text,
    meta: [x.topic, x.ref].filter(Boolean).join(" · "),
    choices: { options: x.choices, answer: x.answer, why: x.why },
  }));
  return { groups: [{ title: "Study topics", items: topics }, ...groupBy(questions, i => i.meta.split(" · ")[0], k => `Questions: ${k}`)] };
}

export async function calmfox() {
  const { sessions = [], goals = [], KINDS = {} } = await import("../../calm/data/sessions.js");
  const goalName = new Map(goals.map(g => [g.id, g.name]));
  const items = sessions.map(x => ({
    id: x.id,
    title: x.title,
    meta: [KINDS[x.kind] ?? x.kind, x.minutes && `${x.minutes} min`].filter(Boolean).join(" · "),
    text: x.summary,
    list: [...(x.opening ?? []), ...(x.prompts ?? []).slice(0, 4)],
    group: x.goal,
  }));
  return { groups: groupBy(items, i => i.group, k => goalName.get(k) ?? cap(k)) };
}

export async function toolfox() {
  const reg = await import("../../tools/registry.js");
  const cats = new Map((reg.CATEGORIES ?? []).map(c => [c.id, c.name]));
  const calcs = (reg.CALCS ?? []).map(c => ({ id: c.id, title: c.name, text: c.blurb, group: c.cat, href: `/tools/calc/${c.id}` }));
  const builders = (reg.BUILDERS ?? []).map(b => ({ id: b.id, title: b.name, text: b.blurb, href: b.path }));
  const tables = (reg.TABLES ?? []).map(t => ({ id: t.id, title: t.name ?? t.title ?? t.id, text: t.blurb, href: `/tools/data/${t.id}` }));
  return {
    groups: [
      { title: "Builders", items: builders },
      ...groupBy(calcs, i => i.group, k => `Calculators: ${cats.get(k) ?? k}`),
      { title: "Reference tables", items: tables },
    ],
  };
}

export async function bodyfox() {
  const { NOTES = [] } = await import("../../body/data/notes.js");
  // Each note matches part names by a pattern like /^femur/; show it as a name.
  const nameOf = n =>
    cap(String(n.match?.source ?? n.name ?? "").replace(/^\^/, "").replace(/[\\()[\]|?*+$]/g, " ").replace(/\s+/g, " ").trim());
  const items = NOTES.map((n, i) => ({ id: String(i), title: nameOf(n) || `Part ${i + 1}`, text: n.text ?? "" }));
  return { groups: [{ title: "Body parts with notes", items }] };
}

export async function limberfox() {
  const { moves = [], TYPES = [], PLACES = {} } = await import("../../limber/data/moves.js");
  const { AREAS = [] } = await import("../../limber/data/areas.js");
  const { CHECKS = [] } = await import("../../limber/data/checks.js");
  const typeName = new Map(TYPES.map(t => [t.id, t.name]));
  const areaName = new Map(AREAS.map(a => [a.id, a.short]));
  const dose = d => [d.sets > 1 ? `${d.sets} sets` : null, d.secs ? `${d.secs} s` : `${d.reps} reps`, d.hold ? `${d.hold} s hold` : null, d.perSide ? "each side" : null].filter(Boolean).join(" · ");
  const items = moves.map(m => ({
    id: m.id,
    title: m.name,
    meta: [dose(m.dose), (PLACES[m.place] ?? m.place).toLowerCase(), `level ${m.level}`, m.areas.map(a => areaName.get(a) ?? a).join(", ")].join(" · "),
    text: m.tip,
    list: m.steps,
    group: m.type,
    href: `/limber?tab=moves&move=${encodeURIComponent(m.id)}`,
  }));
  const areas = AREAS.map(a => ({
    id: `area-${a.id}`,
    title: a.name,
    meta: `${a.open.length} to open it up · ${a.wake.length} to wake it up`,
    text: a.why,
    list: a.signs,
    href: `/limber?tab=areas&area=${encodeURIComponent(a.id)}`,
  }));
  const checks = CHECKS.map(c => ({
    id: `check-${c.id}`,
    title: c.name,
    meta: [areaName.get(c.area), c.kind, c.perSide ? "each side" : null].filter(Boolean).join(" · "),
    text: c.meaning,
    list: c.how,
    href: `/limber?tab=checks&check=${encodeURIComponent(c.id)}`,
  }));
  return {
    groups: [
      { title: "Problem areas", items: areas },
      { title: "Self-checks", items: checks },
      ...groupBy(items, i => i.group, k => typeName.get(k) ?? cap(k)),
    ],
  };
}

export async function leapfox() {
  const { drills = [], KINDS = [] } = await import("../../leap/data/drills.js");
  const { GOALS = [] } = await import("../../leap/data/goals.js");
  const kindName = new Map(KINDS.map(k => [k.id, k.name]));
  const legs = { two: "two feet", one: "one foot", split: "alternating", either: "any" };
  const items = drills.map(d => ({
    id: d.id,
    title: d.name,
    meta: [legs[d.legs], `level ${d.level}`, `${d.reps} ${d.unit}${d.perSide ? " each side" : ""}`].filter(Boolean).join(" · "),
    text: d.tip,
    list: d.steps,
    group: d.kind,
    href: `/leap?tab=drills&drill=${encodeURIComponent(d.id)}`,
  }));
  const goals = GOALS.map(g => ({
    id: `goal-${g.id}`,
    title: g.name,
    meta: [`${g.takeoff === "both" ? "one & two feet" : g.takeoff === "one" ? "one-foot" : "two-foot"} takeoff`, g.approach ? "with sprints" : null].filter(Boolean).join(" · "),
    text: g.blurb,
    list: [`Sport drills: ${g.sport.join(", ")}`, `Tests: ${g.tests.join(", ")}`],
  }));
  return { groups: [{ title: "Sports & events", items: goals }, ...groupBy(items, i => i.group, k => kindName.get(k) ?? cap(k))] };
}

export async function deutschfox() {
  const [{ UNITS = [], LEVELS = [] }, { nouns = [] }, { SHIFTS = [] }, { SENTENCES = [], RULES = {} }, { TEXTS = [] }, pf] = await Promise.all([
    import("../../deutsch/data/path.js"),
    import("../../deutsch/data/nouns.js"),
    import("../../deutsch/data/sounds.js"),
    import("../../deutsch/data/sentences.js"),
    import("../../deutsch/data/reading.js"),
    import("../../deutsch/data/prefixes.js"),
  ]);
  const [en, cv, md] = await Promise.all([
    import("../../deutsch/data/endings.js"),
    import("../../deutsch/data/conversations.js"),
    import("../../deutsch/data/media.js"),
  ]);
  const art = { m: "der", f: "die", n: "das", pl: "die" };
  const units = UNITS.map(u => ({
    id: u.id,
    title: u.title,
    meta: [u.level, `${u.quiz.length} questions`, u.drills.length ? `drills: ${u.drills.map(d => d.kind).join(", ")}` : null].filter(Boolean).join(" · "),
    text: u.goal,
    list: [...u.notes.map(n => `${n.h}: ${n.t}`), ...u.quiz.map(([q, c, a]) => `Q: ${q} → ${c[a]}`)],
    group: u.level,
    href: `/deutsch?tab=path&unit=${encodeURIComponent(u.id)}`,
  }));
  const words = nouns.map(n => ({
    id: n.id,
    title: `${art[n.gender]} ${n.de}`,
    meta: [n.en, n.plural ? `pl. ${n.plural}` : null, n.level, n.weak ? "weak noun" : null].filter(Boolean).join(" · "),
    group: n.gender,
  }));
  const shifts = SHIFTS.map(s => ({ id: s.id, title: `${s.from} → ${s.to}`, text: s.tip, list: s.pairs.map(([en, de]) => `${en} → ${de}`) }));
  const sentences = SENTENCES.map(x => ({
    id: x.id,
    title: x.de + x.end,
    meta: [x.level, RULES[x.rule]?.name, x.en].filter(Boolean).join(" · "),
    list: x.alts.length ? x.alts.map(a => `Also: ${a}${x.end}`) : undefined,
  }));
  const texts = TEXTS.map(t => ({
    id: t.id,
    title: t.title,
    meta: `${t.level} · ${t.topic}`,
    text: t.text.join(" "),
    list: t.questions.map(([q, c, a]) => `Q: ${q} → ${c[a]}`),
    href: `/deutsch?tab=ueben&tool=${encodeURIComponent(`read:${t.id}`)}`,
  }));
  const roots = (pf.ROOTS ?? []).map(r => ({
    id: r.inf,
    title: `${r.inf} (${r.en})`,
    meta: `${r.level} · ${r.verbs.length} verbs · ${r.nouns.length} nouns · nouns in ${r.stem}`,
    list: [
      ...r.verbs.map(v => {
        const f = pf.verbForms(r, v);
        return `${f.say}: ${v.en} (er ${f.er}, ${f.perfekt})`;
      }),
      ...r.nouns.map(n => `${pf.nounForms(r, n).label}: ${n.en}${n.lit ? ` ("${n.lit}")` : ""}`),
    ],
    href: `/deutsch?tab=wurzeln&root=${encodeURIComponent(r.inf)}`,
  }));
  const prefixes = (pf.PREFIXES ?? []).map(p => ({ id: p.id, title: `${p.id}-`, meta: `${pf.PREFIX_TYPES[p.type]?.name} · ${p.means}`, text: p.tip }));
  const endings = (en.suffixes ?? []).map(r => ({
    id: r.id,
    title: `${r.end} → ${art[r.gender]}`,
    meta: `${r.level} · ${en.HOW[r.how]?.label} · ${r.words.length} examples · ${r.except.length} exceptions`,
    text: r.tip,
    list: [...r.words.map(w => `${art[w.gender]} ${w.de}: ${w.en}`), ...r.except.map(w => `Exception: ${art[w.gender]} ${w.de} (${w.why})`)],
    href: "/deutsch?tab=endungen",
  }));
  const headsList = (en.heads ?? []).map(h => ({
    id: h.id,
    title: `…${h.head.toLowerCase()} → ${art[h.gender]}`,
    meta: `${h.en} · ${h.words.length + h.except.length} compounds`,
    list: [...h.words, ...h.except].map(w => `${art[w.gender]} ${w.de}: ${w.en}${w.why ? ` (exception: ${w.why})` : ""}`),
    href: "/deutsch?tab=endungen&view=long",
  }));
  const placeName = new Map((cv.PLACES ?? []).map(p => [p.id, `Conversations: ${p.name} (${p.en})`]));
  const convos = (cv.CONVERSATIONS ?? []).map(c => ({
    id: c.id,
    title: c.title,
    meta: `${c.level} · ${c.roles.a[0]} and ${c.roles.b[0]} · ${c.lines.length} lines`,
    list: [...c.lines.map(([r, de, english]) => `${c.roles[r][0]}: ${de} (${english})`), ...(c.tips ?? []).map(t => `Tip: ${t}`)],
    group: c.place,
    href: `/deutsch?tab=gespraeche&convo=${encodeURIComponent(c.id)}`,
  }));
  const kindName = new Map((md.KINDS ?? []).map(k => [k.id, `Media: ${k.name}`]));
  const media = (md.MEDIA ?? []).map(m => ({
    id: m.id,
    title: m.title,
    meta: [m.by, m.levels[0] === m.levels[1] ? m.levels[0] : `${m.levels[0]}–${m.levels[1]}`, m.free === false ? "costs money" : "free", m.embed?.yt ? "plays in app" : m.embed?.audio ? "live radio" : null].filter(Boolean).join(" · "),
    text: m.blurb,
    list: [m.url, m.href, ...(m.songs ?? []).map(([a, t]) => `${t} by ${a}`)].filter(Boolean),
    group: m.kind,
    href: `/deutsch?tab=medien&media=${encodeURIComponent(m.id)}`,
  }));
  const levelName = new Map(LEVELS.map(l => [l.id, `${l.id} path units`]));
  const genderName = { m: "der nouns", f: "die nouns", n: "das nouns", pl: "Plural-only nouns" };
  return {
    groups: [
      ...groupBy(units, i => i.group, k => levelName.get(k) ?? k),
      ...groupBy(words, i => i.group, k => genderName[k] ?? k),
      { title: "Sound shifts", items: shifts },
      { title: "Root verb families (Wurzeln)", items: roots },
      { title: "Prefixes", items: prefixes },
      { title: "Word-order sentences", items: sentences },
      { title: "Reading texts", items: texts },
      { title: "Endungen: gender from the ending", items: endings },
      { title: "Long words: the last word decides", items: headsList },
      ...groupBy(convos, i => i.group, k => placeName.get(k) ?? k),
      ...groupBy(media, i => i.group, k => kindName.get(k) ?? k),
    ],
  };
}

export async function readyfox() {
  const [{ JOBS = [], BRANCHES = [], EVENTS = {}, SOURCES = {} }, { AFT_TABLES = {} }, scoring] = await Promise.all([
    import("../../ready/data/jobs.js"),
    import("../../ready/data/aftTables.js"),
    import("../../ready/model/scoring.js"),
  ]);
  const branchName = new Map(BRANCHES.map(b => [b.id, b.name]));
  const items = JOBS.map(j => {
    const std = scoring.standardsFor?.(j, { sex: "m", age: 20 }, AFT_TABLES) ?? [];
    const fmt = (id, v) => (v == null ? "–" : typeof v === "object" ? Object.entries(v).map(([k, n]) => `${n} ${k}`).join(" or ") : scoring.fmtResult?.(id, v) ?? String(v));
    return {
      id: j.id,
      title: j.name,
      meta: [j.code, j.test.name, j.test.scoring === "aft" && `pass ${j.test.passTotal}+ (60 per event)`].filter(Boolean).join(" · "),
      text: [j.blurb, j.test.note].filter(Boolean).join(" "),
      list: [
        ...std.map(s => `${EVENTS[s.id]?.name}: min ${fmt(s.id, s.min)}${s.aim != null ? `, aim ${fmt(s.id, s.aim)}` : ""}${j.test.scoring === "aft" ? " (age 17-21)" : ""}`),
        ...j.test.sources.map(id => `Source: ${SOURCES[id]?.name} (${SOURCES[id]?.url})`),
      ],
      group: j.branch,
      href: "/ready",
    };
  });
  return { groups: groupBy(items, i => i.group, k => branchName.get(k) ?? cap(k)) };
}

export async function impostor() {
  const { QUESTIONS = [], CATEGORIES = [] } = await import("../../impostor/data/questions.js");
  const catName = new Map(CATEGORIES.map(c => [c.id, c.name]));
  const age = { 7: "kids 7+", 10: "family", 13: "teens 13+", 18: "adults 18+" };
  const items = QUESTIONS.map(q => ({
    id: q.id,
    title: q.majority,
    meta: [q.id, cap(q.difficulty), age[q.minAge] ?? `${q.minAge}+`, q.active ? null : "retired"].filter(Boolean).join(" · "),
    text: `Impostor: ${q.impostor}`,
    tags: [q.category, q.difficulty],
    group: q.category,
  }));
  return { groups: groupBy(items, i => i.group, k => catName.get(k) ?? k) };
}

export async function witfox() {
  const { PROMPTS = [], TOPICS = [] } = await import("../../wit/data/prompts.js");
  const topicName = new Map(TOPICS.map(t => [t.id, t.name]));
  const items = PROMPTS.map(p => ({
    id: p.id,
    title: p.text,
    meta: [p.id, p.minAge >= 13 ? "grown-ups (13+)" : "all ages", p.active ? null : "retired"].filter(Boolean).join(" · "),
    tags: [p.topic, p.minAge >= 13 ? "grown-ups" : "family"],
    group: p.topic,
  }));
  return { groups: groupBy(items, i => i.group, k => topicName.get(k) ?? k) };
}
