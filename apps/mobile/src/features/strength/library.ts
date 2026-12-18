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
export const EQUIPMENT_LABEL: Record<BodyweightEquipment, string> = {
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
  /** Harder to learn or to do at all on day one: suggested to beginners only when nothing else fits. */
  advanced?: boolean;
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
  more: Partial<Pick<Exercise, "measure" | "loaded" | "advanced" | "hard" | "tip">> = {},
): Exercise => ({ id, name, pattern, muscles, equipment, measure: "reps", loaded: equipment.length > 0, ...more });

// Within a pattern, the order is the order of preference for suggestions (the classic lift first).
export const EXERCISES: readonly Exercise[] = [
  // Legs
  x("back_squat", "Back squat", "squat", ["quads", "glutes"], ["barbell"]),
  x("goblet_squat", "Goblet squat", "squat", ["quads", "glutes"], ["dumbbell"]),
  x("leg_press", "Leg press", "squat", ["quads", "glutes"], ["machine"]),
  x("front_squat", "Front squat", "squat", ["quads", "core"], ["barbell"], { advanced: true }),
  x("hack_squat", "Hack squat", "squat", ["quads"], ["machine"]),
  x("bodyweight_squat", "Bodyweight squat", "squat", ["quads", "glutes"], []),
  x("romanian_deadlift", "Romanian deadlift", "hinge", ["hamstrings", "glutes"], ["barbell"]),
  x("db_romanian_deadlift", "Dumbbell Romanian deadlift", "hinge", ["hamstrings", "glutes"], ["dumbbell"]),
  x("deadlift", "Deadlift", "hinge", ["back", "hamstrings", "glutes"], ["barbell"], { advanced: true }),
  x("kettlebell_swing", "Kettlebell swing", "hinge", ["glutes", "hamstrings"], ["kettlebell"]),
  x("single_leg_rdl", "Single-leg Romanian deadlift", "hinge", ["hamstrings", "glutes"], []),
  x("bulgarian_split_squat", "Bulgarian split squat", "lunge", ["quads", "glutes"], ["dumbbell", "bench"]),
  x("walking_lunge", "Walking lunge", "lunge", ["quads", "glutes"], ["dumbbell"]),
  x("step_up", "Step-up", "lunge", ["quads", "glutes"], ["dumbbell", "bench"]),
  x("reverse_lunge", "Reverse lunge", "lunge", ["quads", "glutes"], []),
  x("split_squat", "Split squat", "lunge", ["quads", "glutes"], []),
  x("hip_thrust", "Hip thrust", "glute_bridge", ["glutes"], ["barbell", "bench"]),
  x("db_hip_thrust", "Dumbbell hip thrust", "glute_bridge", ["glutes"], ["dumbbell", "bench"]),
  x("glute_bridge", "Glute bridge", "glute_bridge", ["glutes", "hamstrings"], []),
  x("leg_curl", "Leg curl", "knee_flexion", ["hamstrings"], ["machine"]),
  x("db_leg_curl", "Dumbbell leg curl", "knee_flexion", ["hamstrings"], ["dumbbell", "bench"]),
  x("nordic_curl", "Nordic curl", "knee_flexion", ["hamstrings"], [], { advanced: true, hard: true, tip: "Feet anchored under something sturdy" }),
  x("leg_extension", "Leg extension", "knee_extension", ["quads"], ["machine"]),
  x("standing_calf_raise", "Standing calf raise", "calf", ["calves"], ["machine"]),
  x("db_calf_raise", "Dumbbell calf raise", "calf", ["calves"], ["dumbbell"]),
  x("calf_raise", "Calf raise", "calf", ["calves"], [], { tip: "On a step, one leg at a time when two get easy" }),

  // Push
  x("bench_press", "Bench press", "horizontal_push", ["chest", "triceps", "shoulders"], ["barbell", "bench"]),
  x("db_bench_press", "Dumbbell bench press", "horizontal_push", ["chest", "triceps", "shoulders"], ["dumbbell", "bench"]),
  x("chest_press", "Chest press machine", "horizontal_push", ["chest", "triceps"], ["machine"]),
  x("dip", "Dip", "horizontal_push", ["chest", "triceps"], ["dip_bars"], { loaded: false, hard: true, advanced: true }),
  x("push_up", "Push-up", "horizontal_push", ["chest", "triceps", "shoulders"], [], { tip: "Hands on a bench or wall to make it easier" }),
  x("incline_bench_press", "Incline bench press", "incline_push", ["chest", "shoulders"], ["barbell", "bench"]),
  x("incline_db_press", "Incline dumbbell press", "incline_push", ["chest", "shoulders"], ["dumbbell", "bench"]),
  x("feet_elevated_push_up", "Feet-elevated push-up", "incline_push", ["chest", "shoulders"], []),
  x("cable_fly", "Cable fly", "chest_fly", ["chest"], ["cable"]),
  x("pec_deck", "Pec deck", "chest_fly", ["chest"], ["machine"]),
  x("db_fly", "Dumbbell fly", "chest_fly", ["chest"], ["dumbbell", "bench"]),
  x("overhead_press", "Overhead press", "vertical_push", ["shoulders", "triceps"], ["barbell"]),
  x("db_shoulder_press", "Dumbbell shoulder press", "vertical_push", ["shoulders", "triceps"], ["dumbbell"]),
  x("shoulder_press_machine", "Shoulder press machine", "vertical_push", ["shoulders", "triceps"], ["machine"]),
  x("pike_push_up", "Pike push-up", "vertical_push", ["shoulders", "triceps"], []),
  x("elevated_pike_push_up", "Elevated pike push-up", "vertical_push", ["shoulders", "triceps"], [], { advanced: true, tip: "Feet on a chair or bench" }),
  x("lateral_raise", "Lateral raise", "lateral_raise", ["shoulders"], ["dumbbell"]),
  x("cable_lateral_raise", "Cable lateral raise", "lateral_raise", ["shoulders"], ["cable"]),
  x("face_pull", "Face pull", "rear_delt", ["shoulders", "back"], ["cable"]),
  x("reverse_db_fly", "Reverse dumbbell fly", "rear_delt", ["shoulders", "back"], ["dumbbell"]),
  x("prone_y_raise", "Prone Y raise", "rear_delt", ["shoulders", "back"], [], { tip: "Lying face down, thumbs up" }),
  x("reverse_snow_angel", "Reverse snow angel", "rear_delt", ["shoulders", "back"], [], { tip: "Lying face down, arms sweep from hips to overhead" }),
  x("triceps_pushdown", "Triceps pushdown", "triceps", ["triceps"], ["cable"]),
  x("overhead_triceps_extension", "Overhead triceps extension", "triceps", ["triceps"], ["dumbbell"]),
  x("skull_crusher", "Skull crusher", "triceps", ["triceps"], ["barbell", "bench"], { advanced: true }),
  x("close_grip_push_up", "Close-grip push-up", "triceps", ["triceps", "chest"], []),
  x("bench_dip", "Bench dip", "triceps", ["triceps"], [], { tip: "Hands on a sturdy chair or bench" }),

  // Pull
  x("lat_pulldown", "Lat pulldown", "vertical_pull", ["back", "biceps"], ["cable"]),
  x("pull_up", "Pull-up", "vertical_pull", ["back", "biceps"], ["pullup_bar"], { loaded: false, hard: true, advanced: true }),
  x("chin_up", "Chin-up", "vertical_pull", ["back", "biceps"], ["pullup_bar"], { loaded: false, hard: true, advanced: true }),
  x("db_pullover", "Dumbbell pullover", "vertical_pull", ["back", "chest"], ["dumbbell", "bench"]),
  x("barbell_row", "Barbell row", "horizontal_pull", ["back", "biceps"], ["barbell"]),
  x("seated_cable_row", "Seated cable row", "horizontal_pull", ["back", "biceps"], ["cable"]),
  x("db_row", "One-arm dumbbell row", "horizontal_pull", ["back", "biceps"], ["dumbbell"]),
  x("chest_supported_row", "Chest-supported row", "horizontal_pull", ["back"], ["machine"]),
  x("inverted_row", "Inverted row", "horizontal_pull", ["back", "biceps"], [], { tip: "Under a sturdy table or a low bar" }),
  x("back_extension", "Back extension", "back_extension", ["back", "glutes"], ["machine"]),
  x("superman", "Superman", "back_extension", ["back", "glutes"], []),
  x("barbell_curl", "Barbell curl", "biceps", ["biceps"], ["barbell"]),
  x("db_curl", "Dumbbell curl", "biceps", ["biceps"], ["dumbbell"]),
  x("hammer_curl", "Hammer curl", "biceps", ["biceps"], ["dumbbell"]),
  x("cable_curl", "Cable curl", "biceps", ["biceps"], ["cable"]),

  // Core
  x("plank", "Plank", "core_brace", ["core"], [], { measure: "time" }),
  x("hollow_hold", "Hollow hold", "core_brace", ["core"], [], { measure: "time" }),
  x("dead_bug", "Dead bug", "core_brace", ["core"], []),
  x("hanging_leg_raise", "Hanging leg raise", "core_flexion", ["core"], ["pullup_bar"], { loaded: false, advanced: true }),
  x("cable_crunch", "Cable crunch", "core_flexion", ["core"], ["cable"]),
  x("lying_leg_raise", "Lying leg raise", "core_flexion", ["core"], []),
  x("crunch", "Crunch", "core_flexion", ["core"], []),
  x("pallof_press", "Pallof press", "core_rotation", ["core"], ["cable"]),
  x("side_plank", "Side plank", "core_rotation", ["core"], [], { measure: "time" }),
  x("russian_twist", "Russian twist", "core_rotation", ["core"], []),
  x("bicycle_crunch", "Bicycle crunch", "core_rotation", ["core"], []),
  x("farmers_carry", "Farmer's carry", "carry", ["core", "back"], ["dumbbell"], { measure: "time" }),
];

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

/** Free-text search over names and muscles, for the picker. */
export function searchExercises(query: string, list: readonly Exercise[] = EXERCISES): Exercise[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...list];
  return list.filter((e) => e.name.toLowerCase().includes(q) || e.muscles.some((m) => MUSCLE_LABEL[m].toLowerCase().startsWith(q)));
}
