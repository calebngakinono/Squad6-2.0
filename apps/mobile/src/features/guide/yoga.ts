import type { GuidePlan, GuideStep, NewId } from "./model";

// Build-a-flow for yoga: pick a focus, a length and a level, and get a sequence in the usual shape:
// a gentle warm-up, poses for the focus, then winding down to rest. Holds are fitted to the length
// chosen (poses done on each side take twice the time). Plain data and arithmetic, no AI. Pure, so
// it is unit-tested. The cues double as the one-line guidance shown during the flow (cuesFor).

export type YogaFocus = "full" | "hips" | "back" | "calm";
export type YogaLevel = "gentle" | "flowing";

export const YOGA_FOCUS: readonly { value: YogaFocus; label: string }[] = [
  { value: "full", label: "Full body" },
  { value: "hips", label: "Hips and legs" },
  { value: "back", label: "Back and shoulders" },
  { value: "calm", label: "Calm" },
];
export const YOGA_LENGTHS = [10, 20, 30] as const;
export const YOGA_LEVELS: readonly { value: YogaLevel; label: string }[] = [
  { value: "gentle", label: "Gentle" },
  { value: "flowing", label: "Flowing" },
];

type Pose = { name: string; cue: string; sides?: boolean; focus: readonly YogaFocus[]; flowing?: boolean };

// Names match YOGA_POSES (moves.ts), with "(each side)" added for two-sided poses.
const WARM: readonly Pose[] = [
  { name: "Child's pose", cue: "Knees wide, big toes together, arms long. Breathe into your back.", focus: ["full", "hips", "back", "calm"] },
  { name: "Cat-cow", cue: "On hands and knees: arch as you breathe in, round as you breathe out.", focus: ["full", "hips", "back", "calm"] },
  { name: "Thread the needle", cue: "From hands and knees, slide one arm under the other and rest your shoulder down.", sides: true, focus: ["back", "calm"] },
];

const MAIN: readonly Pose[] = [
  { name: "Downward dog", cue: "Hips up and back, heels reaching down, knees soft if you need.", focus: ["full", "back", "hips"] },
  { name: "Low lunge", cue: "Back knee down, front knee over ankle, sink the hips forward.", sides: true, focus: ["full", "hips"] },
  { name: "High lunge", cue: "Back heel lifted, arms up, front knee bent over the ankle.", sides: true, focus: ["full", "hips"], flowing: true },
  { name: "Warrior I", cue: "Back foot angled, hips facing forward, arms reaching up.", sides: true, focus: ["full", "hips"], flowing: true },
  { name: "Warrior II", cue: "Arms wide over the legs, front knee bent, gaze past the front hand.", sides: true, focus: ["full", "hips"] },
  { name: "Triangle", cue: "Legs straight and wide, reach forward then down to the shin, top arm up.", sides: true, focus: ["full", "hips"] },
  { name: "Chair pose", cue: "Sit back as if into a chair, weight in the heels, arms up.", focus: ["full"], flowing: true },
  { name: "Standing forward fold", cue: "Fold from the hips, knees soft, let the head hang.", focus: ["full", "back", "hips"] },
  { name: "Plank", cue: "Shoulders over wrists, one straight line from head to heels.", focus: ["full", "back"], flowing: true },
  { name: "Cobra", cue: "Lying face down, press up gently with elbows bent, shoulders away from ears.", focus: ["full", "back"] },
  { name: "Upward dog", cue: "Press into straight arms, thighs lifted, chest forward.", focus: ["back"], flowing: true },
  { name: "Bridge", cue: "On your back, feet flat, lift the hips and roll the shoulders under.", focus: ["full", "back", "hips"] },
  { name: "Lizard", cue: "From low lunge, both hands inside the front foot, hips low.", sides: true, focus: ["hips"] },
  { name: "Pigeon", cue: "Front shin across the mat, back leg long, fold forward if it feels good.", sides: true, focus: ["hips", "calm"] },
  { name: "Hamstring stretch", cue: "On your back, one leg up with a strap or hands behind the thigh.", sides: true, focus: ["hips", "calm"] },
  { name: "Seated twist", cue: "Sit tall, one knee bent across, twist towards it from the ribs.", sides: true, focus: ["back", "calm"] },
  { name: "Butterfly", cue: "Soles of the feet together, knees falling open, sit tall.", focus: ["hips", "calm"] },
  { name: "Seated forward fold", cue: "Legs long, fold from the hips with a long back.", focus: ["full", "hips", "back", "calm"] },
];

const COOL: readonly Pose[] = [
  { name: "Supine twist", cue: "On your back, knees drop to one side, arms wide.", sides: true, focus: ["full", "hips", "back", "calm"] },
  { name: "Happy baby", cue: "On your back, hold the outsides of your feet, knees towards the armpits.", focus: ["hips", "calm"] },
  { name: "Legs up the wall", cue: "Hips close to a wall, legs resting up it. Let everything go heavy.", focus: ["calm"] },
  { name: "Corpse pose (rest)", cue: "Lie flat, arms by your sides, eyes closed. Just breathe.", focus: ["full", "hips", "back", "calm"] },
];

const label = (p: Pose) => (p.sides ? `${p.name} (each side)` : p.name);
const weight = (p: Pose) => (p.sides ? 2 : 1);

/** One-line guidance for a step label ("Pigeon (each side)", "Burpees (round 2)", "Squat jumps 3 of 8"). */
export function cueFor(stepLabel: string): string | null {
  const base = stepLabel.replace(/\s*\((each side|round \d+|rest)\)$/i, "").replace(/\s+\d+ of \d+$/, "").trim().toLowerCase();
  const pose = [...WARM, ...MAIN, ...COOL].find((p) => p.name.toLowerCase() === base || p.name.toLowerCase() === `${base} (rest)`);
  return pose?.cue ?? MOVE_CUES[base] ?? null;
}

/** A flow for the choices. The total time lands within a pose's hold of the length asked for. */
export function buildFlow(focus: YogaFocus, minutes: number, level: YogaLevel, newId: NewId): GuidePlan {
  const fits = (p: Pose) => p.focus.includes(focus) && (level === "flowing" || !p.flowing);
  const warm = WARM.filter(fits).slice(0, minutes <= 10 ? 2 : 3);
  const cool = COOL.filter(fits);
  const coolPicked = minutes <= 10 ? [cool[cool.length - 1]] : cool.slice(-Math.min(cool.length, minutes >= 30 ? 3 : 2));
  // How many main poses: about one per 1.5 minutes after the warm-up and cool-down.
  const mainAll = MAIN.filter(fits);
  const mainCount = Math.max(3, Math.min(mainAll.length, Math.round(minutes / 1.6) - warm.length - coolPicked.length));
  const main = mainAll.slice(0, mainCount);
  const poses = [...warm, ...main, ...coolPicked];

  const restS = minutes >= 20 ? 120 : 60; // the final rest is its own length, the rest share the time
  const rest = poses[poses.length - 1];
  const others = poses.slice(0, -1);
  const units = others.reduce((n, p) => n + weight(p), 0);
  const holdRaw = (minutes * 60 - restS) / Math.max(1, units);
  const hold = Math.min(120, Math.max(20, Math.round(holdRaw / 5) * 5));

  const steps: GuideStep[] = [
    ...others.map((p) => ({ id: newId(), kind: "work" as const, label: label(p), target: { kind: "time" as const, seconds: hold * weight(p) } })),
    { id: newId(), kind: "cooldown" as const, label: label(rest), target: { kind: "time" as const, seconds: restS } },
  ];
  const focusLabel = YOGA_FOCUS.find((f) => f.value === focus)!.label;
  return { title: `${focusLabel} flow`, activity: "yoga", templateId: null, values: null, moves: null, steps };
}

// One-line cues for the circuit moves (moves.ts), shown during HIIT.
const MOVE_CUES: Record<string, string> = {
  "jumping jacks": "Jump feet wide as the arms go up, then back together.",
  "high knees": "Run on the spot, knees to hip height, quick arms.",
  "butt kicks": "Run on the spot, heels up towards your glutes.",
  "mountain climbers": "From a plank, drive the knees in one after the other. Hips low.",
  burpees: "Squat, hands down, jump the feet back, then jump up. Step instead of jumping to make it easier.",
  "squat jumps": "Squat down, then jump up and land softly into the next squat.",
  "bodyweight squats": "Feet shoulder-width, sit down and back, stand tall.",
  "reverse lunges": "Step back and lower the back knee, then drive up through the front foot.",
  "skater hops": "Leap side to side, landing on one foot, the other sweeping behind.",
  "push-ups": "Straight line from head to heels, chest to just above the floor. Knees down to make it easier.",
  "incline push-ups": "Hands on a bench or wall, body straight, chest to the edge.",
  "plank shoulder taps": "From a high plank, tap the opposite shoulder without rocking the hips.",
  plank: "Forearms down, body straight, squeeze glutes and stomach.",
  "bicycle crunches": "Elbow towards the opposite knee, legs pedalling slowly.",
  "russian twists": "Lean back a little with a long spine, rotate side to side.",
  "glute bridges": "On your back, feet flat, drive the hips up and squeeze.",
  "step-ups": "Whole foot on the step, drive up through the heel, step down slowly.",
  "kettlebell swings": "Hinge and snap the hips forward: the arms just guide the bell.",
  "dumbbell thrusters": "Front squat with dumbbells at the shoulders, then press overhead as you stand.",
  "jump rope": "Small, quick hops on the balls of the feet, wrists turning the rope.",
  "shadow boxing": "Light on your feet, guard up, quick straight punches.",
  "marching in place": "Lift the knees high, swing the arms, stand tall.",
};
