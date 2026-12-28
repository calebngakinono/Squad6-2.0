import { joinParts } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextLink } from "@/components/text-link";
import { stateOf } from "@/features/workout/machine";
import { useWorkout } from "@/features/workout/use-workout";
import { layout, space } from "@/theme/tokens";
import { openPicker, pickOwnExercises, previewPlan, saveAsRoutine, startStrength } from "./actions";
import { dropDraft, isChanged, openSession, sessionKey, useDrafts } from "./draft";
import { repeatPlan } from "./history";
import { exerciseById } from "./library";
import { asRoutine, sessionLine, type Plan } from "./plan";
import type { Overrides } from "./prefs";
import { ProgramWeek } from "./program-week";
import { comingSessions, WEEKDAY_LABEL, weekAhead } from "./schedule";
import { EMPTY_PLAN } from "./session";
import { SessionView } from "./session-view";
import { goalLabel, goalOf, type Setup } from "./setup";
import { clearPain, clearSwap, newId, useStrength } from "./store";
import { historyKey } from "./templates";
import { useGymToday } from "./today";
import { WeekLanes } from "./week-lanes";

const nameOf = (id: string) => exerciseById(id)?.name ?? id;

/** The person's own changes to the program, each with a confirmed undo. */
function ownChanges(o: Overrides) {
  const confirm = (title: string, ok: string, undo: () => void) => () =>
    Alert.alert(title, undefined, [
      { text: "Cancel", style: "cancel" },
      { text: ok, onPress: undo },
    ]);
  return [
    ...Object.entries(o.swaps).map(([from, to]) => ({
      key: `swap:${from}`,
      title: `${nameOf(to)} instead of ${nameOf(from)}`,
      subtitle: "Your swap",
      undo: confirm(`Go back to ${nameOf(from)}?`, "Go back", () => clearSwap(from)),
    })),
    ...o.pain.map((p) => ({
      key: `pain:${p.id}`,
      title: `${nameOf(p.id)} left out`,
      subtitle: `It hurt on ${new Date(p.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      undo: confirm(`Put ${nameOf(p.id)} back in your program?`, "Put it back", () => clearPain(p.id)),
    })),
  ];
}

const dayLabel = (at: number) => new Date(at).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

type Props = {
  userId: string;
  setup: Setup;
  /** A focus picked for today only, in place of the program's next session. */
  todayFocus: string | null;
  onBackToPlan: () => void;
  /** Choose a different focus for today. */
  onPickFocus: () => void;
  onChangeSetup: () => void;
};

// The training program: the week ahead on top, then the session it opens on, which is the next one (schedule.ts), with
// the athlete lit for it and every exercise to look at or change. Below it the other ways to train today, and the
// program itself. On a rest day or once today is done the next session is still there to start: the program never stops
// anyone training.
export function ProgramView({ userId, setup, todayFocus, onBackToPlan, onPickFocus, onChangeSetup }: Props) {
  const s = useStrength(userId);
  const { fontScale } = useWindowDimensions();
  const [now] = useState(() => new Date());
  const gym = useGymToday(userId, todayFocus)!;
  const drafts = useDrafts();
  const { workout } = useWorkout();
  const running = workout && ["active", "paused"].includes(stateOf(workout.events) ?? "");
  // Which of the coming sessions is on screen; 0 is the next one.
  const [at, setAt] = useState(0);
  // What was started: it stays as it was while this screen slides away.
  const [started, setStarted] = useState<Plan | null>(null);

  const coming = comingSessions({ sessions: gym.sessions, next: gym.nextIndex, weekdays: setup.weekdays, finishes: s.finishes, now });
  const week = fontScale > layout.largeText ? [] : weekAhead({ coming, finishes: s.finishes, now });
  const shown = coming[Math.min(at, coming.length - 1)];
  const plan = started ?? (gym.focus ? gym.plan : shown.session.plan) ?? EMPTY_PLAN;
  const planDay = gym.focus ? undefined : shown.index;
  const key = gym.focus ? sessionKey(gym.focus.id) : sessionKey(shown.session.id, shown.index);
  const early = !gym.focus && shown.day !== null && shown.day !== "Today";
  const changed = isChanged(drafts[key]);
  const show = (k: number) => {
    if (gym.focus) onBackToPlan();
    setAt(k);
  };

  const { level, unit, history } = s;
  const goal = goalOf(setup);
  const ctx = useMemo(() => ({ level, unit, history, newId, goal }), [level, unit, history, goal]);
  const last = s.workouts[0];
  const changes = ownChanges(s.prefs.overrides);
  // Said under the title: why this one, when that isn't simply because it's its day.
  const planned = shown.day === "Tomorrow" ? "tomorrow" : shown.date && WEEKDAY_LABEL[shown.date.getDay()];
  const line = gym.focus ? "Just for today. Your program keeps its place." : at === 0 ? gym.line : planned ? `Planned for ${planned}.` : null;

  return (
    <Screen
      header
      page={key}
      footerWhileTyping={false}
      footer={
        running && !started ? (
          <Button label="Back to your workout" accessibilityHint="Your workout is still running" onPress={() => router.push("/workout")} />
        ) : plan.items.length > 0 ? (
          <Button label={`Start ${plan.title}${early ? " today" : ""}`} icon="play.fill" accessibilityHint="Starts the timer" onPress={() => startStrength(plan, planDay) && setStarted(plan)} />
        ) : (
          <Button
            label="Pick exercises"
            onPress={() => {
              openSession(key, plan);
              openPicker("draft", { many: true });
            }}
          />
        )
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Training program" }} />
      {week.length > 0 ? <ProgramWeek week={week} labels={coming.map((c) => c.session.label)} shown={gym.focus ? null : at} onShow={show} /> : null}

      <SessionView
        plan={plan}
        unit={unit}
        hold={() => openSession(key, plan)}
        links={
          <>
            {plan.items.length > 0 ? <TextLink label="Save as routine" onPress={() => saveAsRoutine(plan)} /> : null}
            {changed ? <TextLink label="Undo changes" onPress={() => dropDraft(key)} /> : null}
          </>
        }
      >
        {line ? <T tone="textSecondary">{line}</T> : null}
        {changed ? <T tone="textSecondary">Changed by you, for this time only.</T> : null}
        {plan.items.length === 0 && !changed ? <T tone="textSecondary">Nothing in the library fits your equipment for this one.</T> : null}
        {gym.focus ? <TextLink label="Back to your program" onPress={onBackToPlan} /> : null}
      </SessionView>

      {week.length > 0 ? null : (
        <View style={styles.section}>
          <SectionHeader title="Coming up" />
          <WeekLanes sessions={coming} open={gym.focus ? -1 : at} onOpen={show} />
        </View>
      )}

      <View style={styles.section}>
        <SectionHeader title="Something else today" />
        <ListGroup>
          <ListRow title="Another muscle group" subtitle="Your program keeps its place" onPress={onPickFocus} />
          {last ? (
            <ListRow
              title="Repeat your last workout"
              subtitle={joinParts(dayLabel(last.at), sessionLine(last.exercises))}
              onPress={() => previewPlan({ plan: repeatPlan(last, ctx), routineId: null })}
            />
          ) : null}
          {s.routines.map((r) => (
            <ListRow
              key={r.id}
              title={r.name}
              subtitle={joinParts("Saved routine", `${r.plan.items.length} ${r.plan.items.length === 1 ? "exercise" : "exercises"}`)}
              onPress={() => previewPlan({ plan: asRoutine(r.plan, newId, (name) => history.get(historyKey(name)) ?? null), routineId: r.id })}
            />
          ))}
          <ListRow title="Pick your own exercises" onPress={pickOwnExercises} />
          <ListRow
            title="Start an empty workout"
            subtitle="The timer starts now. Add exercises as you go."
            chevron={false}
            accessibilityHint="Starts the timer now"
            onPress={() => startStrength(EMPTY_PLAN)}
          />
        </ListGroup>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Your program" subtitle={`${goalLabel(setup.goal)}. ${gym.program.splitLabel}, ${setup.days} days a week.`} />
        {gym.program.notes.map((n) => (
          <T key={n} variant="small" tone="textMuted">
            {n}
          </T>
        ))}
        <ListGroup>
          {changes.map((c) => (
            <ListRow
              key={c.key}
              title={c.title}
              subtitle={c.subtitle}
              chevron={false}
              trailing={
                <T variant="label" tone="accent">
                  Undo
                </T>
              }
              onPress={c.undo}
              accessibilityHint="Asks before undoing it"
            />
          ))}
          <ListRow title="Change setup" subtitle="Goal, days, equipment and what to focus on" onPress={onChangeSetup} />
          <ListRow title="Training history" subtitle="Every workout, and your records" onPress={() => router.push("/history")} />
          <ListRow title="Exercise library" subtitle="How to do each one, and your numbers" onPress={() => router.push({ pathname: "/exercise-picker", params: { target: "browse" } })} />
        </ListGroup>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
});
