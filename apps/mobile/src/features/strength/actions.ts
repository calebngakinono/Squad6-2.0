import { router } from "expo-router";
import { Alert, Linking, Platform } from "react-native";
import { chooseAction } from "@/lib/action-sheet";
import { askForNotifications } from "@/lib/notifications";
import { exerciseNow, goToExercise, refreshRestCue, startWorkout, updatePlan } from "@/features/workout/store";
import { clearDrafts, followsProgram, setDraft, updateDraft, type Draft } from "./draft";
import { addItem, asRoutine, isDone, removeItem, removeSet, replaceItem, type Plan, type PlanItem } from "./plan";
import { alwaysSwap, markPain, markPlanStarted, newId, saveRoutine, trainingMethod, type Routine } from "./store";

// Where an edit goes: the plan being looked at before starting (draft), or the open workout's plan (live).
export type Target = "draft" | "live";

export function applyTo(target: Target, fn: (plan: Plan) => Plan) {
  if (target === "draft") updateDraft(fn);
  else updatePlan(fn);
}

/**
 * Puts an exercise in the plan: in place of `swap`, or at the end. With `always` it replaces that one in the program from
 * now on.
 */
export function chooseExercise(target: Target, item: PlanItem, swap?: PlanItem, always = false) {
  const kept = always && !!swap?.exerciseId && !!item.exerciseId;
  // The program makes the session again with it, so it isn't a change for this time only.
  const enough = kept && target === "draft" && followsProgram();
  if (kept) alwaysSwap(swap.exerciseId!, item.exerciseId!);
  // Swapping the one they are on goes on with the new one, not with something skipped earlier.
  const goOn = target === "live" && !!swap && exerciseNow() === swap.id;
  if (!enough) applyTo(target, (p) => (swap ? replaceItem(p, swap.id, item, newId) : addItem(p, item)));
  if (goOn) goToExercise(item.id);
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
  if (router.canDismiss()) router.dismissAll();
  router.push("/workout");
  clearDrafts();
  return true;
}

/** Opens a plan to look over and change before starting. */
export function previewPlan(draft: Draft) {
  setDraft(draft);
  router.push("/strength-plan");
}

/** Saves a plan as a routine, to do again: asks for a name where the phone can. */
export function saveAsRoutine(plan: Plan, saved?: (routine: Routine) => void) {
  const store = (name: string) => {
    const routine = saveRoutine(name, asRoutine(plan, newId));
    saved?.(routine);
    Alert.alert("Routine saved", `“${routine.name}” is with your training program, under “Something else today”.`);
  };
  if (Platform.OS === "ios") Alert.prompt("Save as routine", "To do this workout again another day.", (name) => name?.trim() && store(name), "plain-text", plan.title);
  else store(plan.title);
}

/** An empty plan with the exercise picker open on it: the person picks every exercise. */
export function pickOwnExercises() {
  previewPlan({ plan: { title: "My workout", focus: null, items: [] }, routineId: null });
  openPicker("draft", { many: true });
}

/** A video search for the exercise (works for every exercise, including ones people create). */
export function openHowTo(name: string) {
  void Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise how to`)}`);
}

/** The exercise screen, over whatever is open. With `target`, what it suggests instead can be swapped in for this one there. */
export function showHowTo(item: PlanItem, target?: Target) {
  router.push({ pathname: "/exercise", params: { ...(item.exerciseId ? { id: item.exerciseId } : { name: item.name }), ...(target ? { target, swap: item.id } : {}) } });
}

/** The drag-to-reorder sheet for the plan or the open workout. */
export function openReorder(target: Target) {
  router.push({ pathname: "/reorder", params: { target } });
}

/** The exercise picker: to add one, to swap one in for `swap` (an item's id), or with `many` to pick several. */
export function openPicker(target: Target, { swap, many }: { swap?: string; many?: boolean } = {}) {
  router.push({ pathname: "/exercise-picker", params: { target, ...(swap ? { swap } : {}), ...(many ? { many: "1" } : {}) } });
}

/** "This hurts": confirms, leaves the exercise out of the program, and swaps it for today. */
function reportPain(target: Target, item: PlanItem) {
  const id = item.exerciseId;
  if (!id) return;
  Alert.alert(
    `Leave ${item.name} out?`,
    "We'll swap it for something else today and leave it out of your program. You can put it back under “Your program”. If the pain carries on, stop and see a physio or doctor.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Leave it out",
        onPress: () => {
          // The program makes its own session again without it. Anywhere else, they pick what to do instead.
          const enough = target === "draft" && followsProgram();
          markPain(id);
          if (!enough) openPicker(target, { swap: item.id });
        },
      },
    ],
  );
}

/** The exercise's menu: how to, swap, it hurts, move, one set less, remove. */
export async function itemMenu(target: Target, plan: Plan, item: PlanItem) {
  const done = item.sets.some(isDone);
  const last = item.sets.at(-1);
  // Before a workout, every set has its own way out in the table.
  const spare = target === "live" && item.sets.length > 1 && last && !isDone(last) ? last : null;
  const choice = await chooseAction(item.name, [
    { label: "How to do it", value: "howto" as const },
    { label: done ? "Swap for the remaining sets" : "Swap exercise", value: "swap" as const },
    ...(item.exerciseId ? [{ label: "This hurts", value: "pain" as const }] : []),
    ...(plan.items.length > 1 ? [{ label: "Reorder exercises", value: "reorder" as const }] : []),
    ...(spare ? [{ label: `Remove set ${item.sets.length}`, value: "less" as const }] : []),
    { label: done ? "Remove the sets not done" : "Remove exercise", value: "remove" as const, destructive: true },
  ]);
  if (choice === "howto") showHowTo(item, target);
  else if (choice === "swap") openPicker(target, { swap: item.id });
  else if (choice === "pain") reportPain(target, item);
  else if (choice === "reorder") openReorder(target);
  else if (choice === "less") applyTo(target, (p) => removeSet(p, item.id, spare!.id));
  else if (choice === "remove") applyTo(target, (p) => removeItem(p, item.id));
}
