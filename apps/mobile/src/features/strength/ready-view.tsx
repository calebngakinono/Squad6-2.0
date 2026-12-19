import { router, Stack } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Enter } from "@/components/enter";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { space } from "@/theme/tokens";
import { pickOwnExercises, previewPlan, startStrength } from "./actions";
import { targetLine } from "./exercise-card";
import { repeatPlan } from "./history";
import { asRoutine, estimateMinutes, setCount } from "./plan";
import { EMPTY_PLAN } from "./session";
import { goalOf, type Setup } from "./setup";
import { WEEKDAY_SHORT } from "./schedule";
import { stateOf } from "@/features/workout/machine";
import { useWorkout } from "@/features/workout/use-workout";
import { useGymToday } from "./today";
import { topSet } from "./records";
import { newId, useStrength } from "./store";
import { formatSeconds, formatWeight } from "./units";

const dayLabel = (at: number) => new Date(at).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

type Props = {
  userId: string;
  setup: Setup;
  /** A focus picked for today only, in place of the plan's next session. */
  todayFocus?: string | null;
  onBackToPlan?: () => void;
  /** Choose a different focus for today. */
  onPickFocus: () => void;
  onChangeSetup: () => void;
};

// The program once the setup is answered. It leads with where the week stands (today's session, a rest
// day, a missed day, back after a break: schedule.ts) and today's session ready to start, set as a title
// over a ruled list of its exercises (target on the right, last time underneath). Then the week's
// sessions, anything the program couldn't do with this equipment, and the other ways in: repeat last,
// saved routines, another focus, pick exercises, or just start the timer. On a rest day or once today is
// done, the next session is still there to start: the program never stops anyone training.
export function ReadyView({ userId, setup, todayFocus = null, onBackToPlan, onPickFocus, onChangeSetup }: Props) {
  const s = useStrength(userId);
  const gym = useGymToday(userId, todayFocus);
  const sessions = gym?.sessions ?? [];
  const nextIndex = gym?.nextIndex ?? 0;
  const focus = gym?.focus ?? null;
  const planDay = gym?.planDay;
  const today = gym?.plan ?? null;
  const picked = !!todayFocus && gym?.where === "Today's pick";
  const last = s.workouts[0];
  const { workout } = useWorkout();
  const open = workout && ["active", "paused"].includes(stateOf(workout.events) ?? "");

  const { level, unit, history } = s;
  const goal = goalOf(setup);
  const ctx = useMemo(() => ({ level, unit, history, newId, goal }), [level, unit, history, goal]);

  return (
    <Screen
      header
      footer={
        today && today.items.length > 0 ? (
          <Button label={`Start ${today.title}`} accessibilityHint="Starts the timer" onPress={() => startStrength(today, planDay)} />
        ) : (
          <Button label="Pick exercises" onPress={pickOwnExercises} />
        )
      }
    >
      <Stack.Screen options={{ headerShown: true, title: s.prefs.method === "bodyweight" ? "Calisthenics" : "Gym" }} />

      {open ? <Button label="Back to your workout" accessibilityHint="Your workout is still running" onPress={() => router.push("/workout")} /> : null}

      <Enter key={focus?.id ?? `session-${nextIndex}`}>
        {today ? (
        <View style={styles.today}>
          <View style={styles.heading}>
            <T variant="title" accessibilityRole="header">
              {today.title}
            </T>
            <T variant="small" tone={gym?.day.kind === "returning" || gym?.day.kind === "missed" ? "text" : "textMuted"} accessibilityLiveRegion="polite">
              {gym?.line}
            </T>
            <T variant="small" tone="textMuted">
              {gym?.where}
            </T>
            {today.items.length > 0 ? (
              <T variant="small" tone="textMuted">
                {`${today.items.length} exercises · ${setCount(today)} sets · about ${estimateMinutes(today)} min`}
              </T>
            ) : (
              <T variant="small" tone="textMuted">
                Nothing in the library fits your equipment for this one.
              </T>
            )}
          </View>
          {today.items.length > 0 ? (
            <ListGroup>
              {today.items.map((item, k) => {
                // What they lifted last time, so the plan for today reads against it.
                const top = item.last ? topSet(item.last.sets) : null;
                const last = top ? (top.seconds != null ? formatSeconds(top.seconds) : top.weightKg ? `${formatWeight(top.weightKg, unit)} × ${top.reps ?? 0}` : `${top.reps ?? 0} reps`) : null;
                return (
                  <ListRow
                    key={item.id}
                    title={item.name}
                    subtitle={last ? `Last time ${last}` : undefined}
                    value={targetLine(item) ?? undefined}
                    divider={k < today.items.length - 1}
                    leading={
                      <T variant="metric" tone="textMuted" numeric>
                        {k + 1}
                      </T>
                    }
                  />
                );
              })}
            </ListGroup>
          ) : null}
          <Button variant="secondary" label="See or change" onPress={() => previewPlan({ plan: today, routineId: null, planDay })} />
          {picked && onBackToPlan ? <Button variant="ghost" label={`Back to session ${nextIndex + 1} of your plan`} onPress={onBackToPlan} /> : null}
        </View>
      ) : (
        <T variant="title" accessibilityRole="header">
          What are we training today?
        </T>
        )}
      </Enter>

      <Enter index={1} style={styles.section}>
        <SectionHeader title={gym ? `Your week · ${gym.program.splitLabel}` : "Your week"} />
        <ListGroup>
          {sessions.map((f, k) => {
            const weekday = setup.weekdays?.[k];
            return (
              <ListRow
                key={`${f.id}-${k}`}
                inset
                title={`${weekday !== undefined ? WEEKDAY_SHORT[weekday] : k + 1} · ${f.label}`}
                subtitle={`${f.summary} · ${f.plan.items.length} exercises`}
                value={k === nextIndex ? "Next" : undefined}
                highlighted={k === nextIndex}
                divider={k < sessions.length - 1}
                accessibilityHint="Shows this session so you can start it"
                onPress={() => previewPlan({ plan: f.plan, routineId: null, planDay: k })}
              />
            );
          })}
        </ListGroup>
        {gym?.program.notes.map((n) => (
          <T key={n} variant="small" tone="textMuted">
            {n}
          </T>
        ))}
      </Enter>

      <Enter index={2} style={styles.section}>
        <SectionHeader title="Or" />
        <ListGroup>
          {last ? (
            <ListRow
              inset
              title="Repeat last workout"
              subtitle={`${dayLabel(last.at)} · ${last.exercises.map((e) => e.name).slice(0, 3).join(", ")}${last.exercises.length > 3 ? "…" : ""}`}
              onPress={() => previewPlan({ plan: repeatPlan(last, ctx), routineId: null })}
            />
          ) : null}
          {s.routines.map((r) => (
            <ListRow
              key={r.id}
              inset
              title={r.name}
              subtitle={`Saved routine · ${r.plan.items.length} ${r.plan.items.length === 1 ? "exercise" : "exercises"}`}
              onPress={() => previewPlan({ plan: asRoutine(r.plan, newId), routineId: r.id })}
            />
          ))}
          <ListRow inset title="Train something else" subtitle="Pick a muscle group or split" onPress={onPickFocus} />
          <ListRow inset title="Exercise library" subtitle="How to do each one, and your numbers" onPress={() => router.push({ pathname: "/exercise-picker", params: { target: "browse" } })} />
          {today && today.items.length > 0 ? <ListRow inset title="Pick exercises" subtitle="Build your own workout" onPress={pickOwnExercises} /> : null}
          <ListRow
            inset
            title="Just start"
            subtitle="Start the timer, add exercises as you go"
            divider={false}
            chevron={false}
            accessibilityHint="Starts the timer now"
            onPress={() => startStrength(EMPTY_PLAN)}
          />
        </ListGroup>
      </Enter>

      <Button variant="ghost" label="Change setup" onPress={onChangeSetup} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.xxs },
  today: { gap: space.md },
  section: { gap: space.sm },
});
