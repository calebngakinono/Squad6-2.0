import { router } from "expo-router";
import { Alert, Linking } from "react-native";
import { chooseAction } from "@/lib/action-sheet";
import { enableCues } from "@/features/guide/cues";
import { refreshRestCue, startWorkout, updatePlan } from "@/features/workout/store";
import { setDraft, updateDraft, type Draft } from "./draft";
import { moveItem, removeItem, type Plan, type PlanItem } from "./plan";
import { markPlanStarted } from "./store";
import { videoFor } from "./videos";

// Where an edit goes: the plan being looked at before starting (draft), or the open workout's plan (live).
export type Target = "draft" | "live";

export function applyTo(target: Target, fn: (plan: Plan) => Plan) {
  if (target === "draft") updateDraft(fn);
  else updatePlan(fn);
}

/**
 * Starts a strength workout (the timer starts now) and opens it. A session from the weekly plan is
 * remembered, so the next one comes up after it. False if another workout is still open.
 */
export function startStrength(plan: Plan | null, planDay?: number): boolean {
  if (!startWorkout("strength", plan)) {
    Alert.alert("You already have a workout open", "Finish or discard it first.");
    return false;
  }
  if (planDay !== undefined) markPlanStarted(planDay);
  // Asked once, when a gym workout starts: lets "Rest's up" reach a locked phone.
  void enableCues().then((ok) => ok && refreshRestCue());
  router.dismissAll();
  router.push("/workout");
  return true;
}

/** Opens a plan to look over and change before starting. */
export function previewPlan(draft: Draft) {
  setDraft(draft);
  router.push("/strength-plan");
}

/** An empty plan with the exercise picker open on it: the person picks every exercise. */
export function pickOwnExercises() {
  previewPlan({ plan: { title: "My workout", focus: null, items: [] }, routineId: null });
  router.push({ pathname: "/exercise-picker", params: { target: "draft" } });
}

/** A video search for the exercise (works for every exercise, including ones people create). */
export function openHowTo(name: string) {
  void Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise how to`)}`);
}

/** The in-app clip when there is one (wger.de), otherwise a video search. */
export function showHowTo(item: Pick<PlanItem, "exerciseId" | "name">) {
  if (videoFor(item.exerciseId)) router.push({ pathname: "/exercise-video", params: { id: item.exerciseId! } });
  else openHowTo(item.name);
}

export function openPicker(target: Target, swapItemId?: string) {
  router.push({ pathname: "/exercise-picker", params: { target, ...(swapItemId ? { swap: swapItemId } : {}) } });
}

/** The exercise's menu: how to, swap, move, remove. */
export async function itemMenu(target: Target, plan: Plan, item: PlanItem) {
  const index = plan.items.findIndex((i) => i.id === item.id);
  const done = item.sets.some((s) => s.doneId);
  const choice = await chooseAction(item.name, [
    { label: videoFor(item.exerciseId) ? "Watch how to do it" : "Find a how-to video", value: "howto" as const },
    { label: done ? "Swap for the remaining sets" : "Swap exercise", value: "swap" as const },
    ...(index > 0 ? [{ label: "Move up", value: "up" as const }] : []),
    ...(index < plan.items.length - 1 ? [{ label: "Move down", value: "down" as const }] : []),
    { label: done ? "Remove the sets not done" : "Remove exercise", value: "remove" as const, destructive: true },
  ]);
  if (choice === "howto") showHowTo(item);
  else if (choice === "swap") openPicker(target, item.id);
  else if (choice === "up" || choice === "down") applyTo(target, (p) => moveItem(p, item.id, choice === "up" ? -1 : 1));
  else if (choice === "remove") applyTo(target, (p) => removeItem(p, item.id));
}
