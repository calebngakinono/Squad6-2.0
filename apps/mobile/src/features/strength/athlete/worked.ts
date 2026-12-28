import { andList, type StrengthPrefsPayload } from "@squad-six/shared";
import { exerciseById, MUSCLE_LABEL, type Exercise, type Muscle } from "../library";
import type { Plan } from "../plan";
import { ATHLETE_BOX, ATHLETE_PARTS } from "./paths";

// What the athlete shows (athlete.tsx): which parts of the body light up for a muscle, a session or an area, and
// which one a tap is nearest to. Pure, so it is unit-tested.

export type AthletePart = keyof typeof ATHLETE_PARTS;
/** Trained directly, or helping along. */
export type Effort = "main" | "also";
export type Worked = Partial<Record<Muscle, Effort>>;
export type LitParts = Partial<Record<AthletePart, Effort>>;

/** The muscles some exercises train: the first one of each is trained directly, the others help. */
export function workedBy(exercises: readonly (Pick<Exercise, "muscles"> | undefined)[]): Worked {
  const out: Worked = {};
  for (const e of exercises) {
    e?.muscles.forEach((m, i) => {
      if (i === 0) out[m] = "main";
      else out[m] ??= "also";
    });
  }
  return out;
}

export const workedByPlan = (plan: Pick<Plan, "items">): Worked => workedBy(plan.items.map((i) => exerciseById(i.exerciseId)));

/** What the athlete shows, in words: "Trains chest, back and quads." */
export function workedLine(worked: Worked): string {
  const names = (Object.keys(MUSCLE_LABEL) as Muscle[]).filter((m) => worked[m] === "main").map((m) => MUSCLE_LABEL[m].toLowerCase());
  return names.length > 0 ? `Trains ${andList(names)}.` : "";
}

/** What one exercise trains, in words: "Trains chest. Triceps and shoulders help." */
export function worksLine(muscles: readonly Muscle[]): string {
  const [main, ...help] = muscles.map((m) => MUSCLE_LABEL[m]);
  if (!main) return "";
  const names = andList([...help.slice(0, 1), ...help.slice(1).map((m) => m.toLowerCase())]);
  // These three read as one thing, the others as several: "Core helps", "Glutes help".
  const one = help.length === 1 && ["Chest", "Back", "Core"].includes(help[0]);
  return help.length > 0 ? `Trains ${main.toLowerCase()}. ${names} ${one ? "helps" : "help"}.` : `Trains ${main.toLowerCase()}.`;
}

/** Some muscles, all trained directly. */
export const working = (muscles: readonly Muscle[]): Worked => Object.fromEntries(muscles.map((m) => [m, "main"]));

const PARTS: Record<Muscle, readonly AthletePart[]> = {
  chest: ["chest"],
  back: ["back", "lower_back"],
  shoulders: ["shoulders"],
  biceps: ["biceps"],
  triceps: ["triceps"],
  quads: ["quads"],
  hamstrings: ["hamstrings"],
  glutes: ["glutes"],
  calves: ["calves"],
  core: ["core"],
};

export function litParts(worked: Worked): LitParts {
  const out: LitParts = {};
  for (const [muscle, effort] of Object.entries(worked) as [Muscle, Effort][]) for (const part of PARTS[muscle]) out[part] = effort;
  return out;
}

/** The part of the figure to show in a small picture of an exercise: a square around its main muscle. */
export function cropFor(muscle: Muscle | undefined): { x: number; y: number; size: number } {
  switch (muscle) {
    case "core":
      return { x: 110, y: 190, size: 300 };
    case "quads":
    case "hamstrings":
    case "glutes":
      return { x: 110, y: 420, size: 310 };
    case "calves":
      return { x: 130, y: 690, size: 270 };
    default:
      return { x: 75, y: 125, size: 370 };
  }
}

/** Wide enough for a video: the hero of an exercise, with the muscles it trains in the middle. */
export const CLOSE_UP = 16 / 9;
export function closeUpFor(muscle: Muscle | undefined): { x: number; y: number; width: number; height: number } {
  const around = (y: number, width: number) => ({ x: (ATHLETE_BOX.width - width) / 2, y: y - width / CLOSE_UP / 2, width, height: width / CLOSE_UP });
  switch (muscle) {
    case "core":
      return around(345, 340);
    case "quads":
      return around(565, 420);
    case "hamstrings":
      return around(600, 400);
    case "glutes":
      return around(505, 380);
    case "calves":
      return around(792, 370);
    default:
      return around(262, 380);
  }
}

/** The same for a picture with a header over its top: all of it fits below that, and the body goes on behind it. */
export function closeUpBelow({ width, height, top }: { width: number; height: number; top: number }, muscle: Muscle | undefined) {
  const crop = closeUpFor(muscle);
  const scale = Math.min(width / crop.width, (height - top) / crop.height);
  const middle = crop.y + crop.height / 2;
  return { x: crop.x + (crop.width - width / scale) / 2, y: middle - (top + (height - top) / 2) / scale, width: width / scale, height: height / scale };
}

type Point = readonly [x: number, y: number];
export type Area = NonNullable<NonNullable<StrengthPrefsPayload["setup"]>["priorities"]>[number];
export type Joint = NonNullable<NonNullable<StrengthPrefsPayload["setup"]>["limitations"]>[number];

/** Where each area sits on the figure, for finding the one a finger meant. */
export const AREA_POINTS: Record<Area, readonly Point[]> = {
  shoulders: [[170, 200], [371, 212]],
  chest: [[216, 235]],
  back: [[316, 262], [307, 377]],
  arms: [[156, 274], [386, 296], [112, 370], [424, 415]],
  core: [[218, 350]],
  glutes: [[308, 483]],
  legs: [[203, 536], [324, 622], [216, 806], [325, 824]],
};

/** The joints, marked on both halves where both show them. */
export const JOINT_POINTS: Record<Joint, readonly Point[]> = {
  shoulder: [[170, 200], [371, 212]],
  elbow: [[141, 318], [394, 343]],
  wrist: [[84, 432], [449, 474]],
  lower_back: [[307, 384]],
  knee: [[216, 698], [324, 708]],
};

/** The option closest to a tap, given as shares of the figure's width and height. Null when the tap missed the figure. */
export function nearest<K extends string>(points: Record<K, readonly Point[]>, at: { x: number; y: number }): K | null {
  const x = at.x * ATHLETE_BOX.width;
  const y = at.y * ATHLETE_BOX.height;
  let best: K | null = null;
  let distance = REACH;
  for (const [key, list] of Object.entries(points) as [K, readonly Point[]][]) {
    for (const [px, py] of list) {
      const d = Math.hypot(px - x, py - y);
      if (d < distance) {
        distance = d;
        best = key;
      }
    }
  }
  return best;
}

/** How far from a point a tap still counts, in the figure's own units (about a finger's width on a phone). */
const REACH = 130;
