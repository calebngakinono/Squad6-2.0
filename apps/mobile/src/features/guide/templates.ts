import type { Activity } from "@/features/workout/machine";
import type { GuidePlan, GuideStep, NewId, StepKind } from "./model";
import { EASY_MOVES, HIIT_MOVES, YOGA_POSES } from "./moves";

// Suggested sessions per activity. Each is a few settings (how many, how long, how far) that build the
// steps, following common training structure: warm up, the main set, cool down; hard efforts with easy
// recovery between them; beginners alternate running and walking. Settings are edited with steppers;
// after editing a single step the plan becomes custom.

/** pace: seconds per kilometre (shown per mile for people who use miles). */
export type ParamKind = "minutes" | "seconds" | "meters" | "distance" | "count" | "pace";
export type Param = { key: string; label: string; kind: ParamKind; min: number; max: number; step: number };

export type GuideTemplate = {
  id: string;
  activities: readonly Activity[];
  label: string;
  /** Who it's for or what it does, one short line. */
  about: string;
  params: readonly Param[];
  defaults: Record<string, number>;
  /** Circuits and flows start with these moves; null when the template has no moves. */
  moves?: readonly string[];
  build: (v: Record<string, number>, moves: readonly string[], activity: Activity) => Omit<GuideStep, "id">[];
};

const min = (m: number) => ({ kind: "time" as const, seconds: Math.round(m * 60) });
const sec = (s: number) => ({ kind: "time" as const, seconds: s });
const dist = (m: number) => ({ kind: "distance" as const, meters: m });
const step = (kind: StepKind, label: string, target: GuideStep["target"]) => ({ kind, label, target });

const p = (key: string, label: string, kind: ParamKind, lo: number, hi: number, by: number): Param => ({ key, label, kind, min: lo, max: hi, step: by });
const WARM = p("warm", "Warm-up", "minutes", 0, 30, 1);
const COOL = p("cool", "Cool-down", "minutes", 0, 30, 1);

/** Doing / easy words per activity ("Run fast", "Ride hard"). */
const VERB: Partial<Record<Activity, { easy: string; hard: string; noun: string }>> = {
  run: { easy: "Easy run", hard: "Run fast", noun: "run" },
  walk: { easy: "Easy walk", hard: "Brisk walk", noun: "walk" },
  hike: { easy: "Easy hike", hard: "Push the pace", noun: "hike" },
  cycle: { easy: "Easy spin", hard: "Ride hard", noun: "ride" },
  indoor_cardio: { easy: "Easy pace", hard: "Hard pace", noun: "session" },
  swim: { easy: "Easy swim", hard: "Swim strong", noun: "swim" },
};
const verb = (a: Activity) => VERB[a] ?? { easy: "Easy", hard: "Hard", noun: "session" };

/** Warm-up, the main part, cool-down; a zero-length warm-up or cool-down is left out. */
function frame(a: Activity, v: Record<string, number>, main: Omit<GuideStep, "id">[]) {
  return [
    ...(v.warm > 0 ? [step("warmup", `Warm up: ${verb(a).easy.toLowerCase()}`, min(v.warm))] : []),
    ...main,
    ...(v.cool > 0 ? [step("cooldown", `Cool down: ${verb(a).easy.toLowerCase()}`, min(v.cool))] : []),
  ];
}

/** n repeats of a hard effort with recovery between (none after the last). */
function repeats(n: number, hard: (i: number) => Omit<GuideStep, "id">, easy: Omit<GuideStep, "id"> | null) {
  return Array.from({ length: n }, (_, i) => [hard(i), ...(easy && i < n - 1 ? [easy] : [])]).flat();
}

const steady = (id: string, activities: Activity[], label: string, about: string, minutes: number): GuideTemplate => ({
  id,
  activities,
  label,
  about,
  params: [p("minutes", "Time", "minutes", 5, 300, 5)],
  defaults: { minutes },
  build: (v, _m, a) => [step("work", verb(a).easy, min(v.minutes))],
});

const distance = (id: string, activities: Activity[], label: string, about: string, meters: number, lo = 1000, hi = 200_000, by = 500): GuideTemplate => ({
  id,
  activities,
  label,
  about,
  params: [p("meters", "Distance", "distance", lo, hi, by)],
  defaults: { meters },
  build: (v, _m, a) => [step("work", `Steady ${verb(a).noun}`, dist(v.meters))],
});

const timeIntervals = (id: string, activities: Activity[], label: string, about: string, d: Record<string, number>): GuideTemplate => ({
  id,
  activities,
  label,
  about,
  params: [WARM, p("reps", "Repeats", "count", 1, 20, 1), p("hard", "Hard", "minutes", 0.5, 20, 0.5), p("easy", "Easy", "minutes", 0.5, 10, 0.5), COOL],
  defaults: d,
  build: (v, _m, a) =>
    frame(a, v, repeats(v.reps, (i) => step("work", `${verb(a).hard} ${i + 1} of ${v.reps}`, min(v.hard)), step("easy", verb(a).easy, min(v.easy)))),
});

export const TEMPLATES: readonly GuideTemplate[] = [
  // Run
  steady("run_easy", ["run"], "Easy run", "Relaxed pace, you could chat the whole way", 30),
  distance("run_long", ["run"], "Long run", "Steady and unhurried, a set distance", 8000),
  {
    id: "run_intervals",
    activities: ["run"],
    label: "Intervals",
    about: "Short fast repeats with easy jogging between",
    params: [WARM, p("reps", "Repeats", "count", 1, 20, 1), p("fast", "Fast", "meters", 100, 2000, 100), p("easy", "Recovery", "seconds", 30, 300, 15), COOL],
    defaults: { warm: 10, reps: 6, fast: 400, easy: 90, cool: 10 },
    build: (v, _m, a) => frame(a, v, repeats(v.reps, (i) => step("work", `Run fast ${i + 1} of ${v.reps}`, dist(v.fast)), step("easy", "Jog or walk easy", sec(v.easy)))),
  },
  {
    id: "run_tempo",
    activities: ["run"],
    label: "Tempo run",
    about: "Comfortably hard in the middle: you can say a few words, not chat",
    params: [WARM, p("tempo", "Tempo", "minutes", 5, 60, 5), COOL],
    defaults: { warm: 10, tempo: 20, cool: 10 },
    build: (v, _m, a) => frame(a, v, [step("work", "Tempo: comfortably hard", min(v.tempo))]),
  },
  {
    id: "run_walk",
    activities: ["run"],
    label: "Run-walk",
    about: "For starting out or coming back: short runs with walks between",
    params: [WARM, p("reps", "Rounds", "count", 2, 20, 1), p("run", "Run", "minutes", 0.5, 10, 0.5), p("walk", "Walk", "minutes", 0.5, 5, 0.5), COOL],
    defaults: { warm: 5, reps: 8, run: 1, walk: 2, cool: 5 },
    build: (v) => [
      ...(v.warm > 0 ? [step("warmup", "Warm up: walk", min(v.warm))] : []),
      ...repeats(v.reps, (i) => step("work", `Run ${i + 1} of ${v.reps}`, min(v.run)), step("easy", "Walk", min(v.walk))),
      ...(v.cool > 0 ? [step("cooldown", "Cool down: walk", min(v.cool))] : []),
    ],
  },
  steady("run_recovery", ["run"], "Recovery run", "Short and very easy, the day after a hard one", 20),

  // Walk
  steady("walk_brisk", ["walk"], "Brisk walk", "A pace that warms you up", 30),
  distance("walk_distance", ["walk"], "Distance walk", "Walk a set distance", 5000),
  timeIntervals("walk_intervals", ["walk"], "Power intervals", "Brisk stretches with easy walking between", { warm: 5, reps: 5, hard: 3, easy: 2, cool: 5 }),

  // Hike
  {
    id: "hike_out_back",
    activities: ["hike"],
    label: "Out and back",
    about: "Turn around at halfway, by time",
    params: [p("minutes", "Total time", "minutes", 20, 600, 10)],
    defaults: { minutes: 120 },
    build: (v) => [step("work", "Hike out", min(v.minutes / 2)), step("work", "Turn around and head back", min(v.minutes / 2))],
  },
  distance("hike_distance", ["hike"], "Hike a distance", "A loop or a trail of a set length", 8000),

  // Ride
  steady("ride_easy", ["cycle"], "Easy ride", "Relaxed spin", 45),
  distance("ride_distance", ["cycle"], "Distance ride", "A set distance at a steady effort", 30_000, 5000, 300_000, 5000),
  timeIntervals("ride_intervals", ["cycle"], "Intervals", "Hard efforts with easy spinning between", { warm: 10, reps: 5, hard: 3, easy: 3, cool: 10 }),

  // Indoor cardio (treadmill, bike, rower, elliptical)
  steady("cardio_steady", ["indoor_cardio"], "Steady session", "One comfortable, even pace", 30),
  timeIntervals("cardio_intervals", ["indoor_cardio"], "Intervals", "Hard and easy minutes, on any machine", { warm: 5, reps: 6, hard: 1, easy: 2, cool: 5 }),
  {
    id: "cardio_pyramid",
    activities: ["indoor_cardio"],
    label: "Pyramid",
    about: "Hard efforts of 1, 2, 3, 2, 1 minutes with the same easy time after each",
    params: [WARM, COOL],
    defaults: { warm: 5, cool: 5 },
    build: (v, _m, a) => frame(a, v, [1, 2, 3, 2, 1].flatMap((m, i, all) => [step("work", `${verb(a).hard} ${m} min`, min(m)), ...(i < all.length - 1 ? [step("easy", verb(a).easy, min(m))] : [])])),
  },

  // Swim (no GPS in a pool: distance steps move on when you tap Next)
  {
    id: "swim_sets",
    activities: ["swim"],
    label: "Sets",
    about: "Warm up, repeats with short rests, cool down",
    params: [p("warm", "Warm-up", "meters", 0, 800, 50), p("reps", "Repeats", "count", 1, 30, 1), p("each", "Each", "meters", 25, 400, 25), p("rest", "Rest", "seconds", 5, 120, 5), p("cool", "Cool-down", "meters", 0, 400, 50)],
    defaults: { warm: 200, reps: 8, each: 50, rest: 20, cool: 100 },
    build: (v) => [
      ...(v.warm > 0 ? [step("warmup", "Warm up: easy swim", dist(v.warm))] : []),
      ...repeats(v.reps, (i) => step("work", `Swim strong ${i + 1} of ${v.reps}`, dist(v.each)), step("rest", "Rest at the wall", sec(v.rest))),
      ...(v.cool > 0 ? [step("cooldown", "Cool down: easy swim", dist(v.cool))] : []),
    ],
  },
  distance("swim_steady", ["swim"], "Continuous swim", "One steady distance without stopping", 1000, 100, 10_000, 100),
  steady("swim_time", ["swim"], "Swim for time", "Keep moving for a set time", 30),

  // HIIT
  {
    id: "hiit_circuit",
    activities: ["hiit"],
    label: "Classic circuit",
    about: "Each move for a set time, short rests, a longer rest between rounds",
    params: [p("rounds", "Rounds", "count", 1, 10, 1), p("work", "Work", "seconds", 10, 120, 5), p("rest", "Rest", "seconds", 0, 120, 5), p("roundRest", "Between rounds", "seconds", 0, 300, 15)],
    defaults: { rounds: 3, work: 40, rest: 20, roundRest: 60 },
    moves: ["Jumping jacks", "Bodyweight squats", "Mountain climbers", "Push-ups", "Reverse lunges"],
    build: (v, moves) => circuit(v, moves),
  },
  {
    id: "hiit_tabata",
    activities: ["hiit"],
    label: "Tabata",
    about: "20 seconds all-out, 10 seconds rest, eight times per move",
    params: [p("rounds", "Rounds", "count", 1, 12, 1), p("work", "Work", "seconds", 10, 60, 5), p("rest", "Rest", "seconds", 5, 60, 5), p("roundRest", "Between moves", "seconds", 0, 180, 15)],
    defaults: { rounds: 8, work: 20, rest: 10, roundRest: 60 },
    moves: ["Squat jumps", "Mountain climbers"],
    // Tabata repeats one move for all its rounds, then the next move.
    build: (v, moves) =>
      moves.flatMap((m, mi) => [
        ...Array.from({ length: v.rounds }, (_, r) => [
          step("work", `${m} ${r + 1} of ${v.rounds}`, sec(v.work)),
          ...(r < v.rounds - 1 && v.rest > 0 ? [step("rest", "Rest", sec(v.rest))] : []),
        ]).flat(),
        ...(mi < moves.length - 1 && v.roundRest > 0 ? [step("rest", "Rest before the next move", sec(v.roundRest))] : []),
      ]),
  },
  {
    id: "hiit_beginner",
    activities: ["hiit"],
    label: "Beginner circuit",
    about: "No jumping, equal work and rest",
    params: [p("rounds", "Rounds", "count", 1, 6, 1), p("work", "Work", "seconds", 10, 60, 5), p("rest", "Rest", "seconds", 10, 60, 5), p("roundRest", "Between rounds", "seconds", 0, 180, 15)],
    defaults: { rounds: 2, work: 30, rest: 30, roundRest: 60 },
    moves: EASY_MOVES.slice(0, 4),
    build: (v, moves) => circuit(v, moves),
  },

  // Yoga
  flow("yoga_morning", "Morning flow", "Wake up the whole body, about 15 minutes", 45, [
    "Child's pose", "Cat-cow", "Downward dog", "Low lunge (each side)", "Standing forward fold", "Mountain pose",
    "Chair pose", "Warrior I (each side)", "Warrior II (each side)", "Triangle (each side)", "Cobra", "Child's pose", "Corpse pose (rest)",
  ]),
  flow("yoga_mobility", "Mobility for legs and hips", "After running, riding or leg day", 60, [
    "Cat-cow", "Low lunge (each side)", "Lizard (each side)", "Pigeon (each side)", "Hamstring stretch (each side)",
    "Butterfly", "Seated forward fold", "Supine twist (each side)", "Happy baby",
  ]),
  flow("yoga_winddown", "Wind-down", "Slow and quiet, before bed", 60, [
    "Child's pose", "Thread the needle (each side)", "Seated forward fold", "Butterfly", "Supine twist (each side)", "Legs up the wall", "Corpse pose (rest)",
  ]),
];

function circuit(v: Record<string, number>, moves: readonly string[]) {
  return Array.from({ length: v.rounds }, (_, r) => [
    ...moves.flatMap((m, i) => [
      step("work", v.rounds > 1 ? `${m} (round ${r + 1})` : m, sec(v.work)),
      ...(i < moves.length - 1 && v.rest > 0 ? [step("rest", "Rest", sec(v.rest))] : []),
    ]),
    ...(r < v.rounds - 1 && v.roundRest > 0 ? [step("rest", "Rest before the next round", sec(v.roundRest))] : []),
  ]).flat();
}

function flow(id: string, label: string, about: string, hold: number, poses: string[]): GuideTemplate {
  return {
    id,
    activities: ["yoga"],
    label,
    about,
    params: [p("hold", "Hold each pose", "seconds", 15, 180, 5)],
    defaults: { hold },
    moves: poses,
    // Poses done on each side get twice the time.
    build: (v, moves) => moves.map((m) => step("work", m, sec(/each side/i.test(m) ? v.hold * 2 : v.hold))),
  };
}

export const templatesFor = (activity: Activity) => TEMPLATES.filter((t) => t.activities.includes(activity));
export const templateById = (id: string | null | undefined) => TEMPLATES.find((t) => t.id === id);

/** Activities that can follow a plan (everything except "Other"). Strength has its own planner. */
export const PLANNABLE: readonly Activity[] = ["run", "walk", "hike", "cycle", "swim", "hiit", "indoor_cardio", "yoga"];
export const canPlan = (a: Activity) => PLANNABLE.includes(a);

/** Moves the person can add to a circuit or flow. */
export const movesFor = (activity: Activity): readonly string[] => (activity === "yoga" ? YOGA_POSES : activity === "hiit" ? HIIT_MOVES : []);

/** A plan from a template with these settings (missing settings take the template's defaults). */
export function fromTemplate(t: GuideTemplate, activity: Activity, newId: NewId, values?: Record<string, number> | null, moves?: readonly string[] | null): GuidePlan {
  const v = { ...t.defaults, ...(values ?? {}) };
  for (const prm of t.params) v[prm.key] = Math.min(prm.max, Math.max(prm.min, v[prm.key]));
  const m = moves ?? t.moves ?? [];
  return { title: t.label, activity, templateId: t.id, values: v, moves: t.moves ? [...m] : null, steps: t.build(v, m, activity).map((s) => ({ ...s, id: newId() })) };
}

/** Rebuild a template plan after a setting or its moves changed. A custom plan is returned unchanged. */
export function rebuild(plan: GuidePlan, newId: NewId, values?: Record<string, number>, moves?: readonly string[]): GuidePlan {
  const t = templateById(plan.templateId);
  if (!t) return plan;
  return { ...fromTemplate(t, plan.activity, newId, { ...(plan.values ?? {}), ...(values ?? {}) }, moves ?? plan.moves), title: plan.title };
}

export const emptyPlan = (activity: Activity, title = "My plan"): GuidePlan => ({ title, activity, templateId: null, values: null, moves: null, steps: [] });
