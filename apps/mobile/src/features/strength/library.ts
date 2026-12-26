import { andList } from "@squad-six/shared";

// The exercise library behind suggested strength workouts and the exercise picker. Plain data, no AI:
// each exercise belongs to one movement pattern (a squat, a horizontal push...), which is how
// templates pick exercises and how swaps find sensible alternatives (same pattern, equipment you have).

export type Equipment =
  | "barbell"
  | "dumbbell"
  | "bench"
  | "machine"
  | "cable"
  | "kettlebell"
  | "pullup_bar"
  | "dip_bars"
  | "bands"
  | "rings"
  | "parallettes"
  | "vest";

/** What a bodyweight (calisthenics) athlete can say they have. Nothing ticked means no equipment. */
export const BODYWEIGHT_EQUIPMENT = ["pullup_bar", "dip_bars", "bands", "rings", "parallettes", "vest"] as const;
export type BodyweightEquipment = (typeof BODYWEIGHT_EQUIPMENT)[number];
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbells",
  bench: "Bench",
  machine: "Machine",
  cable: "Cable",
  kettlebell: "Kettlebell",
  pullup_bar: "Pull-up bar",
  dip_bars: "Dip bars",
  bands: "Resistance bands",
  rings: "Gymnastic rings",
  parallettes: "Parallettes",
  vest: "Weighted vest",
};

/** Everything someone can train with: the equipment an exercise needs must all be in here. */
export type Kit = readonly Equipment[];
export type Muscle = "chest" | "back" | "shoulders" | "biceps" | "triceps" | "quads" | "hamstrings" | "glutes" | "calves" | "core";
export type Pattern =
  | "squat"
  | "hinge"
  | "lunge"
  | "glute_bridge"
  | "knee_flexion"
  | "knee_extension"
  | "calf"
  | "horizontal_push"
  | "incline_push"
  | "chest_fly"
  | "vertical_push"
  | "lateral_raise"
  | "rear_delt"
  | "horizontal_pull"
  | "vertical_pull"
  | "back_extension"
  | "biceps"
  | "triceps"
  | "core_flexion"
  | "core_brace"
  | "core_rotation"
  | "carry";

/** How hard an exercise is to learn and to do at all: what a beginner, intermediate or advanced athlete starts on. */
export type ExerciseLevel = "beginner" | "intermediate" | "advanced";

/**
 * Bodyweight progression ladders (calisthenics). Each step is harder than the one before; a step can have
 * several exercises when the same level of difficulty is reached with different equipment (rings, a vest).
 */
export type Family = "push_up" | "pull_up" | "row" | "squat" | "dip" | "core" | "pike";
export const FAMILY_LABEL: Record<Family, string> = {
  push_up: "Push-up",
  pull_up: "Pull-up",
  row: "Row",
  squat: "Squat",
  dip: "Dip",
  core: "Core",
  pike: "Pike and handstand",
};

/** reps: counted repetitions. time: a hold, in seconds. */
export type Measure = "reps" | "time";

export type Exercise = {
  id: string;
  name: string;
  pattern: Pattern;
  /** Main muscle first. */
  muscles: readonly Muscle[];
  /** Everything needed besides your body; empty means none. */
  equipment: readonly Equipment[];
  measure: Measure;
  /** Weight is entered per set. False for bodyweight moves (no weight field). */
  loaded: boolean;
  /** Advanced exercises are suggested to beginners only when nothing else fits. */
  level: ExerciseLevel;
  /** One arm or one leg at a time. */
  unilateral?: boolean;
  /** Its place on a bodyweight progression ladder. */
  progression?: { family: Family; step: number };
  /** Hard bodyweight moves (pull-ups, dips): fewer reps are suggested. */
  hard?: boolean;
  /** One short line on set-up, when the name alone isn't enough. */
  tip?: string;
};

/**
 * A gym athlete's equipment. "bodyweight" is kept only to read setups saved before training methods
 * (2026-12-18); those now count as the Bodyweight method with no equipment.
 */
export type Access = "gym" | "dumbbells" | "bodyweight";

export const ACCESS: readonly { value: Access; label: string; equipment: Kit }[] = [
  { value: "gym", label: "Full gym", equipment: ["barbell", "dumbbell", "bench", "machine", "cable", "kettlebell", "pullup_bar", "dip_bars", "bands"] },
  { value: "dumbbells", label: "Dumbbells and a bench", equipment: ["dumbbell", "bench"] },
  { value: "bodyweight", label: "No equipment", equipment: [] },
];

/** Gym or Bodyweight (calisthenics): chosen in the program setup, decides the exercises and the workout's name. */
export type Method = "gym" | "bodyweight";

/** The kit for a method: the gym's equipment, or the bodyweight athlete's own pieces. */
export function kitFor(p: { method: Method; access: Access; equipment: readonly BodyweightEquipment[] }): Kit {
  if (p.method === "bodyweight") return p.equipment;
  return ACCESS.find((a) => a.value === p.access)?.equipment ?? ACCESS[0].equipment;
}

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  biceps: "Biceps",
  triceps: "Triceps",
  quads: "Quads",
  hamstrings: "Hamstrings",
  glutes: "Glutes",
  calves: "Calves",
  core: "Core",
};

const x = (
  id: string,
  name: string,
  pattern: Pattern,
  muscles: Muscle[],
  equipment: Equipment[],
  more: Partial<Pick<Exercise, "measure" | "loaded" | "level" | "unilateral" | "progression" | "hard" | "tip">> = {},
): Exercise => ({ id, name, pattern, muscles, equipment, measure: "reps", loaded: equipment.length > 0, level: "beginner", ...more });

const on = (family: Family, step: number) => ({ progression: { family, step } });

// Within a pattern, the order is the order of preference for suggestions (the classic lift first).
export const EXERCISES: readonly Exercise[] = [
  // Legs
  x("back_squat", "Back squat", "squat", ["quads", "glutes"], ["barbell"], { level: "intermediate" }),
  x("goblet_squat", "Goblet squat", "squat", ["quads", "glutes"], ["dumbbell"]),
  x("leg_press", "Leg press", "squat", ["quads", "glutes"], ["machine"]),
  x("front_squat", "Front squat", "squat", ["quads", "core"], ["barbell"], { level: "advanced" }),
  x("hack_squat", "Hack squat", "squat", ["quads"], ["machine"]),
  x("bodyweight_squat", "Bodyweight squat", "squat", ["quads", "glutes"], [], { ...on("squat", 2) }),
  x("romanian_deadlift", "Romanian deadlift", "hinge", ["hamstrings", "glutes"], ["barbell"], { level: "intermediate" }),
  x("db_romanian_deadlift", "Dumbbell Romanian deadlift", "hinge", ["hamstrings", "glutes"], ["dumbbell"]),
  x("deadlift", "Deadlift", "hinge", ["back", "hamstrings", "glutes"], ["barbell"], { level: "advanced" }),
  x("kettlebell_swing", "Kettlebell swing", "hinge", ["glutes", "hamstrings"], ["kettlebell"], { level: "intermediate" }),
  x("single_leg_rdl", "Single-leg Romanian deadlift", "hinge", ["hamstrings", "glutes"], [], { unilateral: true }),
  x("bulgarian_split_squat", "Bulgarian split squat", "lunge", ["quads", "glutes"], ["dumbbell", "bench"], { unilateral: true }),
  x("walking_lunge", "Walking lunge", "lunge", ["quads", "glutes"], ["dumbbell"], { unilateral: true }),
  x("step_up", "Step-up", "lunge", ["quads", "glutes"], ["dumbbell", "bench"], { unilateral: true }),
  x("reverse_lunge", "Reverse lunge", "lunge", ["quads", "glutes"], [], { unilateral: true }),
  x("split_squat", "Split squat", "lunge", ["quads", "glutes"], [], { unilateral: true, ...on("squat", 3) }),
  x("hip_thrust", "Hip thrust", "glute_bridge", ["glutes"], ["barbell", "bench"], { level: "intermediate" }),
  x("db_hip_thrust", "Dumbbell hip thrust", "glute_bridge", ["glutes"], ["dumbbell", "bench"]),
  x("glute_bridge", "Glute bridge", "glute_bridge", ["glutes", "hamstrings"], []),
  x("leg_curl", "Leg curl", "knee_flexion", ["hamstrings"], ["machine"]),
  x("db_leg_curl", "Dumbbell leg curl", "knee_flexion", ["hamstrings"], ["dumbbell", "bench"]),
  x("nordic_curl", "Nordic curl", "knee_flexion", ["hamstrings"], [], { level: "advanced", hard: true, tip: "Feet anchored under something sturdy" }),
  x("leg_extension", "Leg extension", "knee_extension", ["quads"], ["machine"]),
  x("standing_calf_raise", "Standing calf raise", "calf", ["calves"], ["machine"]),
  x("db_calf_raise", "Dumbbell calf raise", "calf", ["calves"], ["dumbbell"]),
  x("calf_raise", "Calf raise", "calf", ["calves"], [], { tip: "On a step, one leg at a time when two get easy" }),
  // Bodyweight squat ladder
  x("assisted_squat", "Assisted squat", "squat", ["quads", "glutes"], [], { ...on("squat", 1), tip: "Hold a door frame or the back of a chair" }),
  x("bw_bulgarian_split_squat", "Bodyweight Bulgarian split squat", "lunge", ["quads", "glutes"], [], { level: "intermediate", unilateral: true, ...on("squat", 4), tip: "Back foot on a chair or sofa" }),
  x("shrimp_squat", "Shrimp squat", "squat", ["quads", "glutes"], [], { level: "advanced", hard: true, unilateral: true, ...on("squat", 5) }),
  x("pistol_squat", "Pistol squat", "squat", ["quads", "glutes"], [], { level: "advanced", hard: true, unilateral: true, ...on("squat", 6), tip: "Sit to a box or hold a door frame until you can do it free" }),

  // Push
  x("bench_press", "Bench press", "horizontal_push", ["chest", "triceps", "shoulders"], ["barbell", "bench"], { level: "intermediate" }),
  x("db_bench_press", "Dumbbell bench press", "horizontal_push", ["chest", "triceps", "shoulders"], ["dumbbell", "bench"]),
  x("chest_press", "Chest press machine", "horizontal_push", ["chest", "triceps"], ["machine"]),
  x("dip", "Dip", "horizontal_push", ["chest", "triceps"], ["dip_bars"], { loaded: false, hard: true, level: "intermediate", ...on("dip", 3) }),
  x("push_up", "Push-up", "horizontal_push", ["chest", "triceps", "shoulders"], [], { tip: "Hands on a bench or wall to make it easier", ...on("push_up", 3) }),
  x("incline_bench_press", "Incline bench press", "incline_push", ["chest", "shoulders"], ["barbell", "bench"], { level: "intermediate" }),
  x("incline_db_press", "Incline dumbbell press", "incline_push", ["chest", "shoulders"], ["dumbbell", "bench"]),
  x("feet_elevated_push_up", "Feet-elevated push-up", "incline_push", ["chest", "shoulders"], [], { level: "intermediate", ...on("push_up", 4) }),
  x("cable_fly", "Cable fly", "chest_fly", ["chest"], ["cable"]),
  x("pec_deck", "Pec deck", "chest_fly", ["chest"], ["machine"]),
  x("db_fly", "Dumbbell fly", "chest_fly", ["chest"], ["dumbbell", "bench"]),
  x("overhead_press", "Overhead press", "vertical_push", ["shoulders", "triceps"], ["barbell"], { level: "intermediate" }),
  x("db_shoulder_press", "Dumbbell shoulder press", "vertical_push", ["shoulders", "triceps"], ["dumbbell"]),
  x("shoulder_press_machine", "Shoulder press machine", "vertical_push", ["shoulders", "triceps"], ["machine"]),
  x("pike_push_up", "Pike push-up", "vertical_push", ["shoulders", "triceps"], [], { ...on("pike", 1) }),
  x("elevated_pike_push_up", "Elevated pike push-up", "vertical_push", ["shoulders", "triceps"], [], { level: "advanced", tip: "Feet on a chair or bench", ...on("pike", 2) }),
  x("lateral_raise", "Lateral raise", "lateral_raise", ["shoulders"], ["dumbbell"]),
  x("cable_lateral_raise", "Cable lateral raise", "lateral_raise", ["shoulders"], ["cable"]),
  x("face_pull", "Face pull", "rear_delt", ["shoulders", "back"], ["cable"]),
  x("reverse_db_fly", "Reverse dumbbell fly", "rear_delt", ["shoulders", "back"], ["dumbbell"]),
  x("prone_y_raise", "Prone Y raise", "rear_delt", ["shoulders", "back"], [], { tip: "Lying face down, thumbs up" }),
  x("reverse_snow_angel", "Reverse snow angel", "rear_delt", ["shoulders", "back"], [], { tip: "Lying face down, arms sweep from hips to overhead" }),
  x("triceps_pushdown", "Triceps pushdown", "triceps", ["triceps"], ["cable"]),
  x("overhead_triceps_extension", "Overhead triceps extension", "triceps", ["triceps"], ["dumbbell"]),
  x("skull_crusher", "Skull crusher", "triceps", ["triceps"], ["barbell", "bench"], { level: "advanced" }),
  x("close_grip_push_up", "Close-grip push-up", "triceps", ["triceps", "chest"], []),
  x("bench_dip", "Bench dip", "triceps", ["triceps"], [], { tip: "Hands on a sturdy chair or bench", ...on("dip", 1) }),
  // Bodyweight push ladders
  x("incline_push_up", "Incline push-up", "horizontal_push", ["chest", "triceps", "shoulders"], [], { ...on("push_up", 1), tip: "Hands on a bench, table or wall: the higher, the easier" }),
  x("knee_push_up", "Knee push-up", "horizontal_push", ["chest", "triceps", "shoulders"], [], on("push_up", 2)),
  x("ring_push_up", "Ring push-up", "horizontal_push", ["chest", "triceps", "shoulders"], ["rings"], { loaded: false, level: "intermediate", ...on("push_up", 4), tip: "Rings a few centimetres off the floor" }),
  x("archer_push_up", "Archer push-up", "horizontal_push", ["chest", "triceps", "shoulders"], [], { level: "advanced", hard: true, unilateral: true, ...on("push_up", 5) }),
  x("pseudo_planche_push_up", "Pseudo planche push-up", "horizontal_push", ["chest", "shoulders", "triceps"], [], { level: "advanced", hard: true, ...on("push_up", 6), tip: "Hands by the hips, fingers turned out, lean forward" }),
  x("negative_dip", "Negative dip", "horizontal_push", ["chest", "triceps"], ["dip_bars"], { loaded: false, level: "intermediate", ...on("dip", 2), tip: "Jump to the top, lower for 3–5 seconds" }),
  x("ring_dip", "Ring dip", "horizontal_push", ["chest", "triceps"], ["rings"], { loaded: false, level: "advanced", hard: true, ...on("dip", 4) }),
  x("weighted_dip", "Weighted dip", "horizontal_push", ["chest", "triceps"], ["dip_bars", "vest"], { level: "advanced", hard: true, ...on("dip", 4) }),
  x("wall_handstand_hold", "Wall handstand hold", "vertical_push", ["shoulders", "core"], [], { measure: "time", level: "intermediate", ...on("pike", 3), tip: "Chest facing the wall, walk your feet up it" }),
  x("wall_handstand_push_up", "Wall handstand push-up", "vertical_push", ["shoulders", "triceps"], [], { level: "advanced", hard: true, ...on("pike", 4) }),
  x("band_pull_apart", "Band pull-apart", "rear_delt", ["shoulders", "back"], ["bands"], { loaded: false }),

  // Pull
  x("lat_pulldown", "Lat pulldown", "vertical_pull", ["back", "biceps"], ["cable"]),
  x("pull_up", "Pull-up", "vertical_pull", ["back", "biceps"], ["pullup_bar"], { loaded: false, hard: true, level: "intermediate", ...on("pull_up", 4) }),
  x("chin_up", "Chin-up", "vertical_pull", ["back", "biceps"], ["pullup_bar"], { loaded: false, hard: true, level: "intermediate", ...on("pull_up", 3) }),
  x("db_pullover", "Dumbbell pullover", "vertical_pull", ["back", "chest"], ["dumbbell", "bench"]),
  x("barbell_row", "Barbell row", "horizontal_pull", ["back", "biceps"], ["barbell"], { level: "intermediate" }),
  x("seated_cable_row", "Seated cable row", "horizontal_pull", ["back", "biceps"], ["cable"]),
  x("db_row", "One-arm dumbbell row", "horizontal_pull", ["back", "biceps"], ["dumbbell"], { unilateral: true }),
  x("chest_supported_row", "Chest-supported row", "horizontal_pull", ["back"], ["machine"]),
  x("inverted_row", "Inverted row", "horizontal_pull", ["back", "biceps"], [], { tip: "Under a sturdy table or a low bar", ...on("row", 1) }),
  x("back_extension", "Back extension", "back_extension", ["back", "glutes"], ["machine"]),
  x("superman", "Superman", "back_extension", ["back", "glutes"], []),
  x("barbell_curl", "Barbell curl", "biceps", ["biceps"], ["barbell"]),
  x("db_curl", "Dumbbell curl", "biceps", ["biceps"], ["dumbbell"]),
  x("hammer_curl", "Hammer curl", "biceps", ["biceps"], ["dumbbell"]),
  x("cable_curl", "Cable curl", "biceps", ["biceps"], ["cable"]),
  // Bodyweight pull ladders
  x("scapular_pull_up", "Scapular pull-up", "vertical_pull", ["back"], ["pullup_bar"], { loaded: false, ...on("pull_up", 1), tip: "Arms stay straight: only the shoulder blades move" }),
  x("negative_pull_up", "Negative pull-up", "vertical_pull", ["back", "biceps"], ["pullup_bar"], { loaded: false, ...on("pull_up", 2), tip: "Jump or step to the top, lower for 3–5 seconds" }),
  x("band_assisted_pull_up", "Band-assisted pull-up", "vertical_pull", ["back", "biceps"], ["pullup_bar", "bands"], { loaded: false, ...on("pull_up", 2), tip: "Band looped over the bar, under a knee or foot" }),
  x("archer_pull_up", "Archer pull-up", "vertical_pull", ["back", "biceps"], ["pullup_bar"], { loaded: false, level: "advanced", hard: true, unilateral: true, ...on("pull_up", 5) }),
  x("weighted_pull_up", "Weighted pull-up", "vertical_pull", ["back", "biceps"], ["pullup_bar", "vest"], { level: "advanced", hard: true, ...on("pull_up", 5) }),
  x("ring_row", "Ring row", "horizontal_pull", ["back", "biceps"], ["rings"], { loaded: false, ...on("row", 1), tip: "The more upright you stand, the easier" }),
  x("feet_elevated_inverted_row", "Feet-elevated inverted row", "horizontal_pull", ["back", "biceps"], [], { level: "intermediate", ...on("row", 2), tip: "Under a sturdy table, heels on a chair" }),

  // Core
  x("plank", "Plank", "core_brace", ["core"], [], { measure: "time" }),
  x("hollow_hold", "Hollow hold", "core_brace", ["core"], [], { measure: "time", level: "intermediate", ...on("core", 2) }),
  x("dead_bug", "Dead bug", "core_brace", ["core"], [], { ...on("core", 1) }),
  x("hanging_leg_raise", "Hanging leg raise", "core_flexion", ["core"], ["pullup_bar"], { loaded: false, hard: true, level: "advanced", ...on("core", 4) }),
  x("cable_crunch", "Cable crunch", "core_flexion", ["core"], ["cable"]),
  x("lying_leg_raise", "Lying leg raise", "core_flexion", ["core"], [], { ...on("core", 2) }),
  x("crunch", "Crunch", "core_flexion", ["core"], []),
  x("pallof_press", "Pallof press", "core_rotation", ["core"], ["cable"]),
  x("side_plank", "Side plank", "core_rotation", ["core"], [], { measure: "time" }),
  x("russian_twist", "Russian twist", "core_rotation", ["core"], []),
  x("bicycle_crunch", "Bicycle crunch", "core_rotation", ["core"], []),
  // Bodyweight core ladder
  x("hollow_rock", "Hollow rock", "core_brace", ["core"], [], { level: "intermediate", ...on("core", 3) }),
  x("hanging_knee_raise", "Hanging knee raise", "core_flexion", ["core"], ["pullup_bar"], { loaded: false, ...on("core", 3) }),
  x("tuck_l_sit", "Tuck L-sit", "core_brace", ["core"], ["parallettes"], { measure: "time", loaded: false, level: "intermediate", ...on("core", 3) }),
  x("v_up", "V-up", "core_flexion", ["core"], [], { level: "intermediate", ...on("core", 4) }),
  x("l_sit", "L-sit", "core_brace", ["core"], ["parallettes"], { measure: "time", loaded: false, level: "advanced", hard: true, ...on("core", 5) }),
  x("toes_to_bar", "Toes-to-bar", "core_flexion", ["core"], ["pullup_bar"], { loaded: false, level: "advanced", hard: true, ...on("core", 5) }),
  x("farmers_carry", "Farmer's carry", "carry", ["core", "back"], ["dumbbell"], { measure: "time" }),
];

/** A bodyweight ladder, easiest step first. */
export const familySteps = (family: Family): Exercise[] =>
  EXERCISES.filter((e) => e.progression?.family === family).sort((a, b) => a.progression!.step - b.progression!.step);

/** Multi-joint movements; the rest (curls, raises, flys, calves, core) isolate one area. */
const COMPOUND: readonly Pattern[] = ["squat", "hinge", "lunge", "glute_bridge", "horizontal_push", "incline_push", "vertical_push", "horizontal_pull", "vertical_pull", "carry"];
export const isCompound = (e: Pick<Exercise, "pattern">) => COMPOUND.includes(e.pattern);

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));
const BY_NAME = new Map(EXERCISES.map((e) => [e.name.toLowerCase(), e]));

export const exerciseById = (id: string | null | undefined) => (id ? BY_ID.get(id) : undefined);
export const exerciseByName = (name: string) => BY_NAME.get(name.trim().toLowerCase());

export function canDo(e: Exercise, kit: Kit): boolean {
  return e.equipment.every((q) => kit.includes(q));
}

/** Good replacements: same movement first, then exercises for the same main muscle. Only ones you can do. */
export function alternativesFor(e: Exercise, kit: Kit, exclude: readonly string[] = []): Exercise[] {
  const usable = EXERCISES.filter((o) => o.id !== e.id && !exclude.includes(o.id) && canDo(o, kit));
  const same = usable.filter((o) => o.pattern === e.pattern);
  const muscle = usable.filter((o) => o.pattern !== e.pattern && o.muscles[0] === e.muscles[0]);
  return [...same, ...muscle];
}

/** What it takes besides your body: "Barbell and bench", "No equipment". */
export function needsLine(e: Pick<Exercise, "equipment">): string {
  if (e.equipment.length === 0) return "No equipment";
  const [first, ...rest] = e.equipment.map((q) => EQUIPMENT_LABEL[q]);
  return andList([first, ...rest.map((r) => r.toLowerCase())]);
}
