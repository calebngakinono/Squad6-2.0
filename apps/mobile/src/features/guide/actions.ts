import { router } from "expo-router";
import { chooseAction } from "@/lib/action-sheet";
import type { Activity } from "@/features/workout/machine";
import { updateGuide } from "@/features/workout/store";
import { addStep, moveStep, removeStep, updateStep, type GuidePlan, type GuideStep, type StepKind } from "./model";
import { newGuideId, updateGuideDraft } from "./store";
import { rebuild } from "./templates";

// Where an edit goes: the plan before starting (draft) or the open workout's plan (live, where steps
// already reached stay fixed).
export type GuideTarget = "draft" | "live";

export function applyGuide(target: GuideTarget, fn: (plan: GuidePlan, reached: number) => GuidePlan) {
  if (target === "draft") updateGuideDraft((p) => fn(p, 0));
  else updateGuide(fn);
}

export async function stepMenu(target: GuideTarget, plan: GuidePlan, step: GuideStep, reached: number) {
  const i = plan.steps.findIndex((s) => s.id === step.id);
  const choice = await chooseAction(step.label, [
    ...(i > reached ? [{ label: "Move up", value: "up" as const }] : []),
    ...(i < plan.steps.length - 1 ? [{ label: "Move down", value: "down" as const }] : []),
    ...(step.target.kind !== "open" ? [{ label: "Until I tap Next instead", value: "open" as const }] : []),
    { label: "Remove step", value: "remove" as const, destructive: true },
  ]);
  if (choice === "up" || choice === "down") applyGuide(target, (p, r) => moveStep(p, step.id, choice === "up" ? -1 : 1, r));
  else if (choice === "open") applyGuide(target, (p) => updateStep(p, step.id, { target: { kind: "open" } }));
  else if (choice === "remove") applyGuide(target, (p, r) => removeStep(p, step.id, r));
}

type StepChoice = { label: string; kind: StepKind; target: GuideStep["target"] };

/** The kinds of step people add by hand, per activity. Numbers are starting points to edit. */
function stepChoices(a: Activity): StepChoice[] {
  const time = (seconds: number) => ({ kind: "time" as const, seconds });
  const dist = (meters: number) => ({ kind: "distance" as const, meters });
  if (a === "swim") {
    return [
      { label: "Swim 100 m", kind: "work", target: dist(100) },
      { label: "Rest 30 s", kind: "rest", target: time(30) },
      { label: "Easy swim 5 min", kind: "easy", target: time(300) },
    ];
  }
  const easy = a === "run" ? "Easy run" : a === "cycle" ? "Easy spin" : a === "walk" || a === "hike" ? "Easy walk" : "Easy pace";
  const hard = a === "run" ? "Run fast" : a === "cycle" ? "Ride hard" : a === "walk" || a === "hike" ? "Brisk walk" : "Hard pace";
  const gps = a === "run" || a === "walk" || a === "hike" || a === "cycle";
  return [
    { label: `${easy}, 5 min`, kind: "easy", target: time(300) },
    { label: `${hard}, 2 min`, kind: "work", target: time(120) },
    ...(gps ? [{ label: `${hard}, 400 m`, kind: "work" as const, target: dist(400) }, { label: `${easy}, 1 km`, kind: "easy" as const, target: dist(1000) }] : []),
    { label: "Rest, 1 min", kind: "rest", target: time(60) },
  ];
}

/** Adds a step: circuits and flows pick a move; other activities pick a kind of step. */
export async function addStepFlow(target: GuideTarget, plan: GuidePlan) {
  if (plan.activity === "hiit" || plan.activity === "yoga") {
    router.push({ pathname: "/guide-moves", params: { target } });
    return;
  }
  const choice = await chooseAction("Add a step", stepChoices(plan.activity).map((c) => ({ label: c.label, value: c })), "You can change its length after.");
  if (!choice) return;
  const label = choice.label.replace(/,.*$/, "");
  applyGuide(target, (p) => addStep(p, { kind: choice.kind, label, target: choice.target }, newGuideId));
}

/**
 * Adds a move (HIIT) or pose (yoga). A suggested circuit or flow keeps its settings and is rebuilt with
 * the new move; a custom plan (or one under way) gets one more timed step.
 */
export function addMove(target: GuideTarget, plan: GuidePlan, move: string) {
  if (target === "draft" && plan.templateId && plan.moves) {
    applyGuide(target, (p) => rebuild(p, newGuideId, undefined, [...(p.moves ?? []), move]));
    return;
  }
  const seconds = plan.activity === "yoga" ? (/each side/i.test(move) ? 90 : 45) : 40;
  applyGuide(target, (p) => addStep(p, { kind: "work", label: move, target: { kind: "time", seconds } }, newGuideId));
}
