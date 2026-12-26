import { EXERCISES, MUSCLE_LABEL, type Equipment, type Exercise, type Muscle } from "./library";

// Finding an exercise by what people type. Names are written one way in the library and many ways in a gym: "push up",
// "pushups", "DB row", "RDL", "abs". What isn't found gets made a second time, without its history, so this errs on the
// side of finding it. Pure, so it is unit-tested.

const SEPARATORS = /[\s\-–—'’.,/()]+/g;
const split = (s: string) => s.toLowerCase().replace(/['’]/g, "").split(SEPARATORS).filter(Boolean);
const squash = (s: string) => s.toLowerCase().replace(SEPARATORS, "");

/** Whether two names are the same exercise written differently: "push up" and "Push-up". */
export const sameName = (a: string, b: string) => squash(a) === squash(b);

/** Gym shorthand, written out before searching. */
const SHORT: Record<string, string> = {
  db: "dumbbell",
  bb: "barbell",
  kb: "kettlebell",
  bw: "bodyweight",
  rdl: "romanian deadlift",
  ohp: "overhead press",
  bss: "bulgarian split squat",
  hspu: "handstand push up",
};

const CALLED: Record<Muscle, string> = {
  chest: "pecs",
  back: "lats",
  shoulders: "delts",
  biceps: "arms",
  triceps: "arms",
  quads: "legs thighs",
  hamstrings: "legs hams",
  glutes: "legs bum butt",
  calves: "legs calf",
  core: "abs stomach obliques",
};

const AREAS: ReadonlySet<string> = new Set(Object.values(CALLED).flatMap(split));

/** Other names for one exercise. */
const ALSO: Record<string, string> = {
  overhead_press: "military shoulder press",
  push_up: "press up",
  triceps_pushdown: "push down pressdown",
  skull_crusher: "lying triceps extension",
  farmers_carry: "farmers walk",
  back_extension: "hyperextension",
  reverse_db_fly: "rear delt fly",
  face_pull: "rear delt pull",
  cable_fly: "cable crossover",
  pec_deck: "machine chest fly",
  db_row: "single arm dumbbell row",
  back_squat: "barbell squat",
  bench_press: "barbell bench press",
  leg_curl: "hamstring curl",
  bodyweight_squat: "air squat",
};

// "bench" is left out: people who type it want the bench press, not everything done on a bench.
const NEEDS: Partial<Record<Equipment, string>> = {
  barbell: "barbell",
  dumbbell: "dumbbells",
  machine: "machine",
  cable: "cable",
  kettlebell: "kettlebell",
  pullup_bar: "bar",
  dip_bars: "bars",
  bands: "bands",
  rings: "rings",
  parallettes: "parallettes",
  vest: "vest weighted",
};

type Entry = { exercise: Exercise; name: string; names: string[]; also: string[]; rest: string[] };
const INDEX: readonly Entry[] = EXERCISES.map((e) => ({
  exercise: e,
  name: squash(e.name),
  names: split(e.name),
  also: split(ALSO[e.id] ?? ""),
  rest: [...e.muscles.flatMap((m) => split(`${MUSCLE_LABEL[m]} ${CALLED[m]}`)), ...e.equipment.flatMap((q) => split(NEEDS[q] ?? ""))],
}));

/** Whether a typed word is the start of one of these, in singular or plural. */
function starts(words: readonly string[], typed: string): boolean {
  const forms = [typed, ...(typed.length > 3 && typed.endsWith("s") ? [typed.slice(0, -1)] : []), ...(typed.length > 5 && typed.endsWith("es") ? [typed.slice(0, -2)] : [])];
  return words.some((w) => forms.some((f) => w.startsWith(f)));
}

/** How well an exercise matches: its name in full, its name, another name for it, then its muscles and equipment. 0 is not at all. */
function score(e: Entry, typed: string, words: readonly string[]): number {
  // "legs" is asking for a part of the body: a hanging leg raise, which trains the core, comes last.
  if (AREAS.has(typed) && !e.rest.includes(typed)) return words.every((w) => starts(e.names, w)) ? 0.5 : 0;
  const singular = typed.length > 3 && typed.endsWith("s") ? typed.slice(0, -1) : typed;
  if (e.name === typed || e.name === singular) return 6;
  if (e.name.startsWith(typed) || e.name.startsWith(singular)) return 5;
  if (e.name.includes(typed) || e.name.includes(singular) || words.every((w) => starts(e.names, w))) return 4;
  if (words.every((w) => starts([...e.names, ...e.also], w))) return 3;
  if (words.every((w) => starts([...e.names, ...e.also, ...e.rest], w))) return words.some((w) => starts(e.names, w)) ? 2 : 1;
  return 0;
}

/** The exercises for what someone typed, best match first. Everything, in the library's order, for nothing. */
export function searchExercises(query: string): Exercise[] {
  const words = split(query).flatMap((w) => (SHORT[w] ? split(SHORT[w]) : [w]));
  if (words.length === 0) return [...EXERCISES];
  const typed = words.join("");
  return INDEX.map((e) => ({ exercise: e.exercise, score: score(e, typed, words) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.exercise);
}
