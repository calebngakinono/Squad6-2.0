import type { StrengthPrefsPayload } from "@squad-six/shared";
import { EXERCISES, canDo, exerciseById, type Exercise, type Kit, type Method, type Muscle, type Pattern } from "./library";
import { estimateMinutes, type Plan } from "./plan";
import { avoidedBy, buildSession, EXERCISE_RANGE, slot as s, type BuildContext, type Goal, type Level, type Limitation, type Slot } from "./templates";

// The training program: which sessions make up the week and what each one holds. Deterministic and free
// (no AI): the same answers always give the same program. The reasoning, and which parts rest on research
// and which are our own product rules, is written up in docs/training-programming.md.

export type Split = NonNullable<NonNullable<StrengthPrefsPayload["setup"]>["split"]>;
export type Priority = NonNullable<NonNullable<StrengthPrefsPayload["setup"]>["priorities"]>[number];
export type SessionId =
  | "full_a" | "full_b" | "full_c"
  | "upper_a" | "upper_b" | "lower_a" | "lower_b"
  | "push_a" | "push_b" | "pull_a" | "pull_b" | "legs_a" | "legs_b";

export type SessionTemplate = { id: SessionId; label: string; slots: readonly Slot[] };

// Each session lists more slots than any session needs, most important first: the main lifts, then the
// secondary compound work, then isolation and core. The level and the session's minutes decide how far
// down the list a session goes. A and B days train the same muscles with different lead lifts.
const T: Record<SessionId, SessionTemplate> = {
  full_a: {
    id: "full_a", label: "Full body A",
    slots: [s("main", "squat"), s("main", "horizontal_push"), s("secondary", "horizontal_pull"), s("secondary", "hinge"), s("accessory", "lateral_raise", "vertical_push"), s("accessory", "core_brace"), s("accessory", "biceps"), s("accessory", "calf"), s("accessory", "triceps"), s("accessory", "core_flexion")],
  },
  full_b: {
    id: "full_b", label: "Full body B",
    slots: [s("main", "hinge"), s("main", "vertical_push"), s("secondary", "vertical_pull", "horizontal_pull"), s("secondary", "lunge"), s("accessory", "incline_push", "chest_fly"), s("accessory", "knee_flexion", "glute_bridge"), s("accessory", "core_rotation"), s("accessory", "rear_delt"), s("accessory", "triceps"), s("accessory", "calf")],
  },
  full_c: {
    id: "full_c", label: "Full body C",
    slots: [s("main", "lunge", "squat"), s("main", "incline_push", "horizontal_push"), s("secondary", "horizontal_pull"), s("secondary", "glute_bridge", "hinge"), s("accessory", "lateral_raise"), s("accessory", "core_flexion"), s("accessory", "biceps"), s("accessory", "rear_delt"), s("accessory", "knee_extension"), s("accessory", "carry", "core_brace")],
  },
  upper_a: {
    id: "upper_a", label: "Upper A",
    slots: [s("main", "horizontal_push"), s("main", "horizontal_pull"), s("secondary", "vertical_push"), s("secondary", "vertical_pull"), s("accessory", "lateral_raise"), s("accessory", "biceps"), s("accessory", "triceps"), s("accessory", "rear_delt"), s("accessory", "chest_fly"), s("accessory", "core_brace")],
  },
  upper_b: {
    id: "upper_b", label: "Upper B",
    slots: [s("main", "vertical_pull", "horizontal_pull"), s("main", "incline_push", "horizontal_push"), s("secondary", "horizontal_pull"), s("secondary", "vertical_push", "lateral_raise"), s("accessory", "chest_fly"), s("accessory", "rear_delt"), s("accessory", "biceps"), s("accessory", "triceps"), s("accessory", "lateral_raise"), s("accessory", "core_rotation")],
  },
  lower_a: {
    id: "lower_a", label: "Lower A",
    slots: [s("main", "squat"), s("secondary", "hinge"), s("secondary", "lunge"), s("accessory", "knee_flexion"), s("accessory", "calf"), s("accessory", "core_brace"), s("accessory", "knee_extension"), s("accessory", "glute_bridge"), s("accessory", "core_flexion"), s("accessory", "carry")],
  },
  lower_b: {
    id: "lower_b", label: "Lower B",
    slots: [s("main", "hinge"), s("secondary", "squat"), s("secondary", "glute_bridge"), s("accessory", "lunge"), s("accessory", "knee_extension"), s("accessory", "calf"), s("accessory", "core_flexion"), s("accessory", "knee_flexion"), s("accessory", "core_rotation"), s("accessory", "carry")],
  },
  push_a: {
    id: "push_a", label: "Push A",
    slots: [s("main", "horizontal_push"), s("secondary", "vertical_push"), s("secondary", "incline_push"), s("accessory", "lateral_raise"), s("accessory", "triceps"), s("accessory", "chest_fly"), s("accessory", "triceps"), s("accessory", "lateral_raise"), s("accessory", "core_brace")],
  },
  push_b: {
    id: "push_b", label: "Push B",
    slots: [s("main", "vertical_push"), s("secondary", "incline_push"), s("secondary", "horizontal_push"), s("accessory", "chest_fly"), s("accessory", "lateral_raise"), s("accessory", "triceps"), s("accessory", "rear_delt"), s("accessory", "triceps"), s("accessory", "core_flexion")],
  },
  pull_a: {
    id: "pull_a", label: "Pull A",
    slots: [s("main", "vertical_pull", "horizontal_pull"), s("secondary", "horizontal_pull"), s("secondary", "horizontal_pull", "vertical_pull"), s("accessory", "rear_delt"), s("accessory", "biceps"), s("accessory", "biceps"), s("accessory", "back_extension"), s("accessory", "core_flexion")],
  },
  pull_b: {
    id: "pull_b", label: "Pull B",
    slots: [s("main", "horizontal_pull"), s("secondary", "vertical_pull", "horizontal_pull"), s("secondary", "horizontal_pull"), s("accessory", "rear_delt"), s("accessory", "biceps"), s("accessory", "back_extension"), s("accessory", "biceps"), s("accessory", "carry", "core_rotation")],
  },
  legs_a: {
    id: "legs_a", label: "Legs A",
    slots: [s("main", "squat"), s("secondary", "hinge"), s("secondary", "lunge"), s("accessory", "knee_flexion"), s("accessory", "calf"), s("accessory", "knee_extension"), s("accessory", "glute_bridge"), s("accessory", "core_brace")],
  },
  legs_b: {
    id: "legs_b", label: "Legs B",
    slots: [s("main", "hinge"), s("secondary", "squat"), s("secondary", "glute_bridge"), s("accessory", "knee_extension"), s("accessory", "knee_flexion"), s("accessory", "lunge"), s("accessory", "calf"), s("accessory", "core_flexion"), s("accessory", "carry")],
  },
};

export const sessionTemplate = (id: SessionId) => T[id];

/** A session's name where there is little room: "Full A", "Upper B". */
export const shortLabel = (label: string) => label.replace(" body ", " ");

// The splits each number of days can use, recommended first (docs/training-programming.md, "Splits").
// Every one trains each muscle at least twice a week.
const SPLITS: Record<number, readonly { split: Exclude<Split, "auto">; sessions: readonly SessionId[] }[]> = {
  2: [{ split: "full_body", sessions: ["full_a", "full_b"] }],
  3: [
    { split: "full_body", sessions: ["full_a", "full_b", "full_c"] },
    { split: "upper_lower", sessions: ["upper_a", "lower_a", "full_b"] },
  ],
  4: [
    { split: "upper_lower", sessions: ["upper_a", "lower_a", "upper_b", "lower_b"] },
    { split: "full_body", sessions: ["full_a", "full_b", "full_c", "full_a"] },
  ],
  5: [
    { split: "ppl", sessions: ["push_a", "pull_a", "legs_a", "upper_b", "lower_b"] },
    { split: "upper_lower", sessions: ["upper_a", "lower_a", "upper_b", "lower_b", "full_c"] },
  ],
  6: [
    { split: "ppl", sessions: ["push_a", "pull_a", "legs_a", "push_b", "pull_b", "legs_b"] },
    { split: "upper_lower", sessions: ["upper_a", "lower_a", "upper_b", "lower_b", "upper_a", "lower_a"] },
  ],
};

export const SPLIT_LABEL: Record<Exclude<Split, "auto">, string> = { full_body: "Full body", upper_lower: "Upper / lower", ppl: "Push / pull / legs" };

const clampDays = (d: number) => Math.min(6, Math.max(2, Math.round(d)));

/** The splits on offer for this many days, recommended first, with their sessions in order. */
export function splitOptions(days: number) {
  return SPLITS[clampDays(days)].map((o, i) => ({
    split: o.split,
    label: o.split === "ppl" && clampDays(days) === 5 ? "Push / pull / legs + upper / lower" : SPLIT_LABEL[o.split],
    recommended: i === 0,
    sessions: o.sessions.map((id) => T[id]),
  }));
}

/** The split actually used: the chosen one when this many days offers it, otherwise the recommended one. */
export function resolveSplit(days: number, split: Split = "auto") {
  const options = splitOptions(days);
  return options.find((o) => o.split === split) ?? options[0];
}

// Priorities: one extra exercise for that area on every session that trains it, and one more set on each
// of its exercises (docs/training-programming.md, "Priorities").
const PRIORITY: Record<Priority, { patterns: readonly Pattern[]; extra: readonly Slot[] }> = {
  chest: { patterns: ["horizontal_push", "incline_push", "chest_fly"], extra: [s("accessory", "chest_fly", "incline_push")] },
  back: { patterns: ["horizontal_pull", "vertical_pull"], extra: [s("accessory", "horizontal_pull", "vertical_pull")] },
  shoulders: { patterns: ["vertical_push", "lateral_raise", "rear_delt"], extra: [s("accessory", "lateral_raise", "rear_delt")] },
  arms: { patterns: ["biceps", "triceps"], extra: [s("accessory", "biceps"), s("accessory", "triceps")] },
  legs: { patterns: ["squat", "lunge", "knee_extension", "knee_flexion"], extra: [s("accessory", "knee_extension", "lunge")] },
  glutes: { patterns: ["glute_bridge", "hinge", "lunge"], extra: [s("accessory", "glute_bridge", "lunge")] },
  core: { patterns: ["core_brace", "core_flexion", "core_rotation"], extra: [s("accessory", "core_flexion", "core_brace")] },
};

/** The muscles each priority covers, for the weekly cap and for showing it. */
export const PRIORITY_MUSCLES: Record<Priority, readonly Muscle[]> = {
  chest: ["chest"],
  back: ["back"],
  shoulders: ["shoulders"],
  arms: ["biceps", "triceps"],
  legs: ["quads", "hamstrings"],
  glutes: ["glutes"],
  core: ["core"],
};

/**
 * Most direct sets per muscle per week that supporting (accessory) work may bring it to. Main and secondary
 * lifts always stay; past the cap, extra isolation work is left out. Product rule built on the volume
 * research in docs/training-programming.md (roughly 10–20 weekly sets per muscle for most people).
 */
export const WEEKLY_SET_CAP: Record<Level, number> = { beginner: 12, intermediate: 18, advanced: 22 };
const PRIORITY_CAP_BONUS = 4;

export const PRIORITY_LABEL: Record<Priority, string> = { chest: "Chest", back: "Back", shoulders: "Shoulders", arms: "Arms", legs: "Legs", glutes: "Glutes", core: "Core" };
export const LIMITATION_LABEL: Record<Limitation, string> = { shoulder: "Shoulder", elbow: "Elbow", wrist: "Wrist", lower_back: "Lower back", knee: "Knee" };

/** The session's slots with the priorities added: after the main and secondary work, so they survive a short session. */
export function withPriorities(t: SessionTemplate, priorities: readonly Priority[]): readonly Slot[] {
  const trains = new Set(t.slots.flatMap((x) => x.patterns));
  const extra = priorities.filter((p) => PRIORITY[p].patterns.some((q) => trains.has(q))).flatMap((p) => PRIORITY[p].extra);
  if (extra.length === 0) return t.slots;
  const at = t.slots.findIndex((x) => x.role === "accessory");
  const cut = at === -1 ? t.slots.length : at;
  return [...t.slots.slice(0, cut), ...extra, ...t.slots.slice(cut)];
}

export type ProgramInput = {
  method: Method;
  kit: Kit;
  level: Level;
  goal: Goal;
  days: number;
  minutes?: number;
  split?: Split;
  priorities?: readonly Priority[];
  limitations?: readonly Limitation[];
};

export type ProgramSession = SessionTemplate & { plan: Plan };
export type Program = { split: Exclude<Split, "auto">; splitLabel: string; sessions: ProgramSession[]; notes: string[] };

/**
 * The whole week: each session built in order, avoiding exercises an earlier, different session already
 * uses where an alternative exists (so A and B days differ). A session that repeats in the week (Upper A
 * twice in six days) is the same workout both times, so its numbers can progress.
 */
export function buildProgram(input: ProgramInput, ctx: BuildContext): Program {
  const chosen = resolveSplit(input.days, input.split);
  const priorities = input.priorities ?? [];
  const full: BuildContext = { ...ctx, level: input.level, goal: input.goal, limitations: input.limitations ?? [], method: input.method };
  const built = new Map<SessionId, Plan>();
  const used = new Set<string>();
  const priorityPatterns = new Set(priorities.flatMap((p) => PRIORITY[p].patterns));
  const prioritised = new Set(priorities.flatMap((p) => PRIORITY_MUSCLES[p]));
  // Direct sets each muscle already has this week, to stop supporting work piling up past the cap.
  const direct = new Map<Muscle, number>();
  const timesInWeek = (id: SessionId) => chosen.sessions.filter((x) => x.id === id).length;
  for (const t of chosen.sessions) {
    if (built.has(t.id)) continue;
    const times = timesInWeek(t.id);
    const plan = buildSession(t.label, t.id, withPriorities(t, priorities), input.kit, full, {
      minutes: input.minutes,
      usedElsewhere: used,
      extraSets: (e) => (priorityPatterns.has(e.pattern) ? 1 : 0),
      skip: (e, sets) => {
        const m = e.muscles[0];
        const cap = WEEKLY_SET_CAP[input.level] + (prioritised.has(m) ? PRIORITY_CAP_BONUS : 0);
        return (direct.get(m) ?? 0) + sets * times > cap;
      },
      added: (e, sets) => direct.set(e.muscles[0], (direct.get(e.muscles[0]) ?? 0) + sets * times),
    });
    built.set(t.id, plan);
    for (const i of plan.items) if (i.exerciseId) used.add(i.exerciseId);
  }
  const sessions = chosen.sessions.map((t) => ({ ...t, plan: built.get(t.id)! }));
  return { split: chosen.split, splitLabel: chosen.label, sessions, notes: programNotes(input, sessions) };
}

// What the program couldn't do, said plainly, so nobody is quietly given half a program.
const MISSING: Partial<Record<Pattern, string>> = {
  vertical_pull: "There's no pulling-down movement (pull-ups or pull-downs) without a pull-up bar or a gym, so the back work is rows only. A pull-up bar is the most useful thing to add.",
  horizontal_pull: "There's no row you can do with this equipment. Rows under a sturdy table, rings or a band would cover it.",
  hinge: "There's no hip hinge with this equipment, so the backs of the legs get less work. Single-leg Romanian deadlifts need nothing; a kettlebell or dumbbell helps.",
};

function programNotes(input: ProgramInput, sessions: readonly ProgramSession[]): string[] {
  const notes: string[] = [];
  // The level's minimum number of exercises holds even when the minutes asked for are too few for it.
  const longest = Math.max(...sessions.map((x) => estimateMinutes(x.plan)));
  if (input.minutes && longest >= input.minutes + 10) {
    notes.push(
      `Sessions can take about ${longest} minutes, longer than the ${input.minutes} you picked: ${input.level} sessions have at least ${EXERCISE_RANGE[input.level][0]} exercises. Short on time? Leave out the last ones.`,
    );
  }
  const kitPatterns = new Set(EXERCISES.filter((e) => canDo(e, input.kit) && !avoidedBy(e, input.limitations)).map((e) => e.pattern));
  const wanted = new Set(sessions.flatMap((x) => x.slots.filter((sl) => sl.role !== "accessory").flatMap((sl) => sl.patterns)));
  for (const [pattern, text] of Object.entries(MISSING) as [Pattern, string][]) {
    if (wanted.has(pattern) && !kitPatterns.has(pattern)) notes.push(text);
  }
  if (input.limitations?.length) {
    notes.push(
      `Going easy on your ${input.limitations.map((l) => LIMITATION_LABEL[l].toLowerCase()).join(" and ")}: exercises that load ${input.limitations.length > 1 ? "them" : "it"} heavily are left out. This isn't medical advice: if something hurts, stop and see a physio or doctor.`,
    );
  }
  return notes;
}

/** Direct sets per muscle per week (counted for each exercise's main muscle), for checking volume. */
export function weeklySets(program: Pick<Program, "sessions">): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {};
  for (const session of program.sessions) {
    for (const item of session.plan.items) {
      const e: Exercise | undefined = exerciseById(item.exerciseId);
      if (e) out[e.muscles[0]] = (out[e.muscles[0]] ?? 0) + item.sets.length;
    }
  }
  return out;
}
