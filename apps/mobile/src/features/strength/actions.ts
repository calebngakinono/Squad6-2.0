import { router } from "expo-router";
import { Linking } from "react-native";
import { chooseAction } from "@/lib/action-sheet";
import { updatePlan } from "@/features/workout/store";
import { updateDraft } from "./draft";
import { moveItem, removeItem, type Plan, type PlanItem } from "./plan";
import { videoFor } from "./videos";

// Where an edit goes: the plan being looked at before starting (draft), or the open workout's plan (live).
export type Target = "draft" | "live";

export function applyTo(target: Target, fn: (plan: Plan) => Plan) {
  if (target === "draft") updateDraft(fn);
  else updatePlan(fn);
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
