import { joinParts, spoken } from "@squad-six/shared";
import { Stack } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Alert, Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { Notice } from "@/components/notice";
import { PictureStatusBar } from "@/components/picture-status-bar";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { stateOf } from "@/features/workout/machine";
import { completeSet, currentPlan, editSet, goToExercise, skipWorkoutRest, transitionWorkout, undoSet, updatePlan, type LocalWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { pictureHeader } from "@/theme/navigation";
import { Field, useTheme } from "@/theme/theme";
import { layout, minTouch, space, state as look } from "@/theme/tokens";
import { itemMenu, openPicker, openReorder, showHowTo } from "../actions";
import { ExerciseLine } from "../exercise-line";
import { secondsHeld, startHold, type Hold } from "../hold";
import { exerciseById } from "../library";
import { aimLine, finishLine, holdLine, lastTimeLine, notesOf, progressLine, setsLine, targetLine, weightLine } from "../lines";
import { addSet, doneCount, isDone, isFinished, nextSet, setsFollowing, type PlanItem, type PlanSet } from "../plan";
import { bestsFrom, RECORD_LABEL, sessionRecords } from "../records";
import { newId, useStrength } from "../store";
import { historyKey } from "../templates";
import { fromKg, toKg, weightStep } from "../units";
import { WorkoutBand, type Moment } from "./band";
import { WorkoutClock } from "./clock";
import { Dial } from "./dial";
import { WorkoutDock } from "./dock";
import { useHold, useInFront, useRestPhase } from "./hooks";
import { SetChips } from "./set-chips";

const NAV = 44;
/** The picture below the header, on a phone tall enough for it. */
const BAND = 183;
/** Scrolled this far, the figures in the picture would reach the header; and its words do that this long before its end. */
const AWAY = 12;
const WORDS = 32;
const HEAVIEST_KG = 500;
/** Longer than this, a name takes two lines. */
const LONG = 24;

// A gym workout while it is being done, one exercise at a time: what it is and how it is done, or the rest that is running,
// then this exercise's sets and the numbers of the one to do, large enough to read from the floor and to change with a
// thumb. Log set is always at the bottom. Below the fold: what comes after it, and what is done.
export function LiveWorkout({ workout, onLeave }: { workout: LocalWorkout; /** Leaves the screen after doing this. */ onLeave: (first: () => void) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const { unit } = strength;
  const { server, pending, offline, notice } = useWorkout();
  const [away, setAway] = useState(false);
  const [past, setPast] = useState(false);
  // A set someone tapped: the numbers of a logged one are corrected here first, and saved once.
  const [picked, setPicked] = useState<{ itemId: string; set: PlanSet } | null>(null);
  const following = useRef<{ setId: string; ids: string[] } | null>(null);

  const running = stateOf(workout.events) === "active";
  const plan = currentPlan(workout);
  const next = nextSet(plan, workout.current);
  const pickedItem = plan.items.find((i) => i.id === picked?.itemId);
  const pickedSet = pickedItem?.sets.find((s) => s.id === picked?.set.id);
  const item = pickedSet ? pickedItem! : (next?.item ?? null);
  const fixing = !!pickedSet && isDone(pickedSet);
  const set = fixing ? picked!.set : (pickedSet ?? next?.item.sets[next.index] ?? null);
  const number = item && set ? item.sets.findIndex((s) => s.id === set.id) + 1 : 0;

  // A timed set that is being done. A pause or another set on the screen drops it.
  const [started, setStarted] = useState<Hold | null>(null);
  const hold = running && !fixing && started?.setId === set?.id ? started : null;
  if (started && !hold) setStarted(null);
  const held = useHold(hold, item ? `${item.name}, set ${number} of ${item.sets.length}` : "");

  // Compared with the workouts before this one, which may be in what the server sent already.
  const bests = bestsFrom(strength.workouts, server?.id ?? null);
  const recordsOf = (i: PlanItem) => sessionRecords(i, bests.get(historyKey(i.name)));
  const lastLogged = workout.sets.findLast((s) => !s.deleted);
  const justDone = plan.items.find((i) => i.sets.some((s) => s.doneId === lastLogged?.id));
  const justSet = justDone?.sets.find((s) => s.doneId === lastLogged?.id);
  const best = justDone && justSet ? recordsOf(justDone).get(justSet.id) : undefined;

  useInFront(workout, running);
  const phase = useRestPhase(running ? (workout.rest ?? null) : null, next ? `Next: ${next.item.name}, set ${next.index + 1} of ${next.item.sets.length}.` : "");
  const moment: Moment | null = !running ? "paused" : plan.items.length === 0 ? "empty" : !item ? "done" : hold ? "hold" : phase === "running" ? "rest" : phase === "over" ? "go" : null;
  const news = (moment === "rest" || moment === "go") && !!best;
  const words = plan.items.length === 0 ? "" : held ? holdLine(held, hold!.aim) : news && justSet && best ? `${RECORD_LABEL[best]}: ${setsLine([justSet], unit)}` : progressLine(plan);

  /** Saves what was corrected on a logged set. Says what is wrong with it, or null. */
  const saveFix = () => {
    if (!fixing || !picked || !pickedSet) return null;
    const { reps, seconds, weightKg } = picked.set;
    if (pickedSet.reps === reps && pickedSet.seconds === seconds && pickedSet.weightKg === weightKg) return null;
    return editSet(picked.itemId, picked.set.id, { reps, seconds, weightKg });
  };
  /** Leaves the set someone tapped. False if its numbers can't be right. */
  const settle = () => {
    const problem = saveFix();
    if (problem) {
      haptic.error();
      Alert.alert("Check that set", problem);
      return false;
    }
    Keyboard.dismiss();
    setPicked(null);
    return true;
  };
  // What stands on the screen is what is logged, also for someone who goes back without saving it.
  const leave = useEffectEvent(() => void saveFix());
  useEffect(() => () => leave(), []);

  const pick = (i: PlanItem, s: PlanSet) => {
    if (settle()) setPicked({ itemId: i.id, set: s });
  };
  const goTo = (i: PlanItem) => {
    if (settle()) goToExercise(i.id);
  };
  const change = (values: Partial<Pick<PlanSet, "reps" | "seconds" | "weightKg">>) => {
    if (!item || !set) return;
    if (fixing) {
      setPicked({ itemId: item.id, set: { ...set, ...values } });
      return;
    }
    // Fixed at the first change, so a weight passed on the way never picks up another set.
    if (following.current?.setId !== set.id) following.current = { setId: set.id, ids: setsFollowing(item, set.id) };
    editSet(item.id, set.id, { ...values, follow: following.current.ids });
  };
  const more = (i: PlanItem) => {
    if (!settle()) return;
    following.current = null;
    updatePlan((p) => addSet(p, i.id, newId));
    goToExercise(i.id);
  };
  const log = () => {
    if (!item || !set) return;
    if (hold) editSet(item.id, set.id, { seconds: Math.max(1, secondsHeld(hold)) });
    const problem = completeSet(item.id, set.id);
    if (problem) {
      haptic.error();
      Alert.alert("Check that set", problem);
      return;
    }
    following.current = null;
    Keyboard.dismiss();
    setPicked(null);
  };
  const time = (countIn?: number) => {
    if (!set) return;
    Keyboard.dismiss();
    skipWorkoutRest();
    setStarted(startHold(set.id, set.seconds ?? item?.target?.[0] ?? null, countIn));
  };
  const discard = () =>
    Alert.alert("Discard this workout?", "Its sets are deleted and it won't count. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => onLeave(() => transitionWorkout("cancel")),
      },
    ]);
  const finish = async () => {
    if (!settle()) return;
    const choice = await chooseAction(
      "Finish this workout?",
      [
        { label: "Finish workout", value: "finish" as const },
        { label: "Discard workout", value: "discard" as const, destructive: true },
      ],
      finishLine(plan),
      "Keep going",
    );
    if (choice === "finish") transitionWorkout("finish");
    else if (choice === "discard") discard();
  };

  const top = insets.top + NAV;
  const tall = top + Math.round(Math.min(BAND, height * 0.215));
  const ahead = plan.items.filter((i) => i.id !== item?.id && !isFinished(i));
  const behind = plan.items.filter((i) => i.id !== item?.id && isFinished(i));

  const dock = !running
    ? { main: { label: "Resume", onPress: () => transitionWorkout("resume") } }
    : fixing && item && set
      ? {
          main: { label: `Save set ${number}`, onPress: settle },
          other: {
            label: `Undo set ${number}`,
            removes: true,
            onPress: () => {
              undoSet(item.id, set.id);
              goToExercise(item.id);
              setPicked(null);
            },
          },
        }
      : held
        ? {
            main: held === "ready" ? { label: "Start now", onPress: () => time(0) } : { label: `Stop set ${number}`, hint: "Logs the time you held", onPress: log },
            other: { label: "Cancel", onPress: () => setStarted(null) },
          }
      : item && set
        ? {
            main:
              item.measure === "time"
                ? { label: `Start set ${number}`, hint: "Counts you in, then times the set", onPress: () => time() }
                : { label: `Log set ${number}`, hint: "Logs this set with these numbers and starts your rest", onPress: log },
            // For someone who watched another clock.
            other: item.measure === "time" ? { label: `Log set ${number}`, onPress: log } : undefined,
          }
        : plan.items.length > 0
          ? { main: { label: "Finish workout", onPress: () => void finish() } }
          : { main: { label: "Add an exercise", onPress: () => openPicker("live") } };

  return (
    <Screen
      header="picture"
      // To the top for another exercise, and for the countdown after a set.
      page={`${item?.id} ${lastLogged?.id} ${hold?.goAt}`}
      onScroll={({ nativeEvent: { contentOffset } }) => {
        setAway(contentOffset.y > AWAY);
        setPast(contentOffset.y > tall - top - WORDS);
      }}
      footer={<WorkoutDock {...dock} rest={phase === "running" ? (workout.rest ?? null) : null} hold={hold} away={away} />}
    >
      <Stack.Screen
        options={{
          ...pictureHeader(t, past),
          headerTitleAlign: "center",
          headerTitle: () => (
            <Field on={!past}>
              <WorkoutClock />
            </Field>
          ),
          headerRight: () => (
            <Field on={!past}>
              <Finish onPress={() => void finish()} />
            </Field>
          ),
        }}
      />
      <PictureStatusBar past={past} />
      <View style={styles.band}>
        <WorkoutBand {...{ width, height: tall, top, workout, plan, item, hold, moment, words, news, away }} />
      </View>
      {notice ? <Notice message={notice} /> : null}

      {item && set ? (
        <View style={styles.exercise}>
          <View>
            <View style={styles.title}>
              <T
                variant={item.name.length > LONG ? "workoutCompact" : "workoutTitle"}
                numberOfLines={item.name.length > LONG ? 2 : 1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
                accessibilityRole="header"
                style={styles.name}
              >
                {item.name}
              </T>
              <IconButton icon="ellipsis" label={`Options for ${item.name}`} onPress={() => void itemMenu("live", plan, item)} />
            </View>
            <About item={item} unit={unit} />
          </View>
          <SetChips item={item} unit={unit} shown={set.id} records={recordsOf(item)} onPick={(id) => pick(item, item.sets.find((s) => s.id === id)!)} onAdd={() => more(item)} />
          <View style={styles.dials}>
            {item.loaded ? (
              <Dial
                key={`${set.id}w`}
                value={set.weightKg === null ? null : fromKg(set.weightKg, unit)}
                unit={unit}
                label={`Weight in ${unit === "kg" ? "kilograms" : "pounds"}`}
                step={weightStep(unit)}
                max={Math.floor(fromKg(HEAVIEST_KG, unit))}
                decimal
                onChange={(v) => change({ weightKg: v === null ? null : toKg(v, unit) })}
              />
            ) : null}
            {item.measure === "time" ? (
              <Dial key={`${set.id}s`} value={set.seconds} unit="seconds" label="Seconds" step={5} min={1} max={3600} start={item.target?.[0]} onChange={(seconds) => change({ seconds })} />
            ) : (
              <Dial key={`${set.id}r`} value={set.reps} unit="reps" label="Reps" step={1} min={1} max={100} start={item.target?.[0]} onChange={(reps) => change({ reps })} />
            )}
          </View>
        </View>
      ) : (
        <View style={styles.message}>
          <T variant="workoutTitle" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
            {plan.title}
          </T>
          <T tone="textSecondary">
            {plan.items.length > 0 ? "Finish when you're ready, or add an exercise if you have more in you." : "Add your first exercise, then log each set as you finish it. Six or more logged sets can earn points."}
          </T>
        </View>
      )}

      {pending > 0 && offline ? (
        <T variant="small" tone="warning" accessibilityLiveRegion="polite">
          {`${pending} ${pending === 1 ? "change is" : "changes are"} saved on this phone and will upload once you're online.`}
        </T>
      ) : null}

      {ahead.length > 0 ? (
        <View>
          <SectionHeader title="Up next" action={ahead.length > 1 || item ? { label: "Reorder", onPress: () => openReorder("live") } : undefined} />
          {ahead.map((i, k) => {
            const weight = weightLine(i, unit);
            return (
              <ExerciseLine
                key={i.id}
                name={i.name}
                exercise={exerciseById(i.exerciseId)}
                detail={targetLine(i) ?? `${i.sets.length} ${i.sets.length === 1 ? "set" : "sets"}`}
                note={doneCount(i) > 0 ? `${doneCount(i)} of ${i.sets.length} sets done` : undefined}
                value={weight ? [weight, unit] : undefined}
                icon="chevron.right"
                onPress={() => goTo(i)}
                hint="Does this one now"
                onPicture={() => showHowTo(i, "live")}
                divider={k < ahead.length - 1}
              />
            );
          })}
        </View>
      ) : null}
      {plan.items.length > 0 ? (
        <Button label="Add an exercise" variant="secondary" onPress={() => openPicker("live")} />
      ) : null}
      {behind.length > 0 ? (
        <View>
          <SectionHeader title="Done" />
          {behind.map((i, k) => {
            const record = [...recordsOf(i).values()][0];
            return (
              <ExerciseLine
                key={i.id}
                name={i.name}
                exercise={exerciseById(i.exerciseId)}
                detail={setsLine(i.sets, unit)}
                note={record && RECORD_LABEL[record]}
                best
                icon="checkmark.circle.fill"
                onPress={() => pick(i, i.sets.at(-1)!)}
                hint="Shows its sets, to correct them or to add one"
                divider={k < behind.length - 1}
              />
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}

/** What to aim for, what happened last time, and what is different today. */
function About({ item, unit }: { item: PlanItem; unit: "kg" | "lb" }) {
  const line = joinParts(aimLine(item), lastTimeLine(item, unit));
  return (
    <View>
      {line ? (
        <T variant="small" tone="textSecondary" accessibilityLabel={spoken(line)}>
          {line}
        </T>
      ) : null}
      {notesOf(item, unit).map((n) => (
        <T key={n.text} variant="small" tone={n.tone === "up" ? "accent" : "textSecondary"} numberOfLines={2}>
          {n.short ?? n.text}
        </T>
      ))}
    </View>
  );
}

function Finish({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Finish workout" onPress={onPress} hitSlop={space.sm} style={({ pressed }) => [styles.finish, pressed && { opacity: look.pressedOpacity }]}>
      <T variant="label" maxFontSizeMultiplier={1.2}>
        Finish
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  band: { marginHorizontal: -layout.gutter },
  exercise: { gap: space.md },
  title: { flexDirection: "row", alignItems: "center", gap: space.sm },
  name: { flex: 1 },
  dials: { flexDirection: "row", gap: space.lg },
  message: { gap: space.sm },
  finish: { minHeight: minTouch, paddingHorizontal: space.inset, alignItems: "center", justifyContent: "center" },
});
