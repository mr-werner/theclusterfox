import { AREAS } from "../data/areas.js";

/** Every area's spots for one side of the body, marked on when in focus. */
export function spotsFor(view, focus) {
  return AREAS.flatMap(a =>
    a.spots.filter(s => s.view === view).map(s => ({ ...s, id: a.id, label: a.name, on: focus.includes(a.id) }))
  );
}
