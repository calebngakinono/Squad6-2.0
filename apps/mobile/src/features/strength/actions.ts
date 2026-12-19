import { router } from "expo-router";
import { Alert, Linking } from "react-native";
import { chooseAction } from "@/lib/action-sheet";
import { askForNotifications } from "@/lib/notifications";
import { refreshRestCue, startWorkout, updatePlan } from "@/features/workout/store";
import { setDraft, updateDraft, type Draft } from "./draft";
import { removeItem, type Plan, type PlanItem } from "./plan";
import { markPain, markPlanStarted, trainingMethod } from "./store";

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
  // Bodyweight programs start calisthenics workouts: the same strength scoring, shown as Calisthenics.
  const variant = trainingMethod() === "bodyweight" ? "calisthenics" : undefined;
  if (!startWorkout("strength", plan, { variant })) {
    Alert.alert("You already have a workout open", "Finish or discard it first.");
    return false;
  }
  if (planDay !== undefined) markPlanStarted(planDay);
  // Asked once, when a gym workout starts: lets "Rest's up" reach a locked phone.
  void askForNotifications().then((ok) => ok && refreshRestCue());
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

/** The exercise screen (demo, how to, your numbers, alternatives), over whatever is open. */
export function showHowTo(item: Pick<PlanItem, "exerciseId" | "name">) {
  router.push({ pathname: "/exercise", params: item.exerciseId ? { id: item.exerciseId } : { name: item.name } });
}

/** The drag-to-reorder sheet for the plan or the open workout. */
export function openReorder(target: Target) {
  router.push({ pathname: "/reorder", params: { target } });
}

/** The exercise picker; with `always`, the swap is also kept for the program from now on. */
export function openPicker(target: Target, swapItemId?: string, always = false) {
  router.push({ pathname: "/exercise-picker", params: { target, ...(swapItemId ? { swap: swapItemId } : {}), ...(always ? { always: "1" } : {}) } });
}

/** "This hurts": confirms, leaves the exercise out of the program, and opens the swap for today. */
function reportPain(target: Target, item: PlanItem) {
  const id = item.exerciseId;
  if (!id) return;
  Alert.alert(
    `Leave ${item.name} out?`,
    "We'll swap it for something else today and leave it out of your program. You can put it back from the Workout section. If the pain carries on, stop and see a physio or doctor.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Leave it out",
        onPress: () => {
          markPain(id);
          openPicker(target, item.id);
        },
      },
    ],
  );
}

/** The exercise's menu: how to, swap (today or always), it hurts, move, remove. */
export async function itemMenu(target: Target, plan: Plan, item: PlanItem) {
  const done = item.sets.some((s) => s.doneId);
  const choice = await chooseAction(item.name, [
    { label: "How to do it", value: "howto" as const },
    { label: done ? "Swap for the remaining sets" : "Swap exercise", value: "swap" as const },
    ...(item.exerciseId
      ? [
          { label: "Always use another exercise", value: "always" as const },
          { label: "This hurts", value: "pain" as const },
        ]
      : []),
    ...(plan.items.length > 1 ? [{ label: "Reorder exercises", value: "reorder" as const }] : []),
    { label: done ? "Remove the sets not done" : "Remove exercise", value: "remove" as const, destructive: true },
  ]);
  if (choice === "howto") showHowTo(item);
  else if (choice === "swap") openPicker(target, item.id);
  else if (choice === "always") openPicker(target, item.id, true);
  else if (choice === "pain") reportPain(target, item);
  else if (choice === "reorder") openReorder(target);
  else if (choice === "remove") applyTo(target, (p) => removeItem(p, item.id));
}
