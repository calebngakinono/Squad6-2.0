import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { enableCues } from "@/features/guide/cues";
import { formatParam, planSummary } from "@/features/guide/format";
import type { GuidePlan } from "@/features/guide/model";
import { SettingsCard } from "@/features/guide/settings-card";
import { newGuideId, rememberQuick, rememberStarted, rememberYoga, setGuideDraft, useGuideMemory } from "@/features/guide/store";
import { buildFlow, YOGA_FOCUS, YOGA_LENGTHS, YOGA_LEVELS, type YogaFocus, type YogaLevel } from "@/features/guide/yoga";
import { canPlan, emptyPlan, fromTemplate, templatesFor } from "@/features/guide/templates";
import { placeHint } from "@/features/workout/evidence-tips";
import { ACTIVITIES, activityInfo, type Activity } from "@/features/workout/machine";
import { GOAL_LABEL, goalParam, goalPlan, goalsFor, PLACES, QUICK_START, type GoalKind } from "@/features/workout/session-setup";
import { refreshGuideCues, startWorkout } from "@/features/workout/store";
import { usesMiles } from "@/features/workout/tracking/track";
import { useWorkout } from "@/features/workout/use-workout";
import { space } from "@/theme/tokens";

const QUESTION: Partial<Record<Activity, string>> = {
  swim: "What kind of swim today?",
  hiit: "Which circuit today?",
  indoor_cardio: "What kind of session today?",
};

const NOUN: Partial<Record<Activity, string>> = { run: "run", walk: "walk", hike: "hike", cycle: "ride" };

function openWorkout() {
  router.dismissAll();
  router.push("/workout");
}

// Step 1 for every activity except Gym (its own planner) and Other.
//
// Run, walk, hike and ride are mostly "go", so they start in one tap: Start is pinned at the bottom, and
// above it two optional choices, remembered for next time: Outdoor or Indoor (treadmill, trainer: no
// GPS), and a goal (a distance, a time, or a pace for outdoor runs). Suggested sessions sit underneath
// for anyone who wants structure. Swims, circuits, indoor cardio and yoga lead with their sessions,
// with Just start beside Build my own. Nothing starts the timer except Start or Just start.
export default function PlanWorkoutScreen() {
  const { activity: raw } = useLocalSearchParams<{ activity?: string }>();
  const activity = ACTIVITIES.find((a) => a.value === raw)?.value;
  const { session } = useSession();
  const { memory } = useGuideMemory(session!.user.id);
  const { health } = useWorkout();
  const miles = usesMiles(Intl.DateTimeFormat().resolvedOptions().locale);
  const remembered = activity ? memory.quick[activity] : undefined;
  const [indoor, setIndoor] = useState(remembered?.indoor ?? false);
  const [goal, setGoal] = useState<GoalKind>(remembered?.goal ?? "open");
  const [values, setValues] = useState<Partial<Record<GoalKind, number>>>(remembered?.values ?? {});
  const [yoga, setYoga] = useState<{ focus: YogaFocus; minutes: number; level: YogaLevel }>(memory.yoga ?? { focus: "full", minutes: 20, level: "gentle" });

  if (!activity || !canPlan(activity)) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Plan" }} />
        <EmptyState title="Nothing to plan" message="This activity starts straight away." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const label = activityInfo(activity).label;
  const quick = QUICK_START.has(activity);
  const places = PLACES[activity];
  const goals = goalsFor(activity, indoor);
  const shownGoal: GoalKind = goals.includes(goal) ? goal : "open";
  const stepper = shownGoal === "open" ? null : goalParam(activity, shownGoal);
  const goalValue = stepper ? (values[shownGoal] ?? stepper.start) : 0;
  const last = memory.last[activity];
  const saved = memory.saved.filter((s) => s.plan.activity === activity);
  const open = (plan: GuidePlan, savedId: string | null = null) => {
    setGuideDraft({ plan, savedId, indoor: quick && indoor });
    router.push("/plan-preview");
  };
  const fresh = (plan: GuidePlan): GuidePlan => ({ ...plan, steps: plan.steps.map((s) => ({ ...s, id: newGuideId() })) });

  const noun = NOUN[activity] ?? label.toLowerCase();
  const goalText = stepper ? formatParam(stepper.param, goalValue, miles) : null;
  const startLabel = shownGoal === "distance" || shownGoal === "time" ? `Start ${goalText} ${noun}` : `Start ${noun}`;

  function startQuick() {
    rememberQuick(activity!, { indoor, goal: shownGoal, values });
    const plan = goalPlan(activity!, shownGoal, goalValue, newGuideId, `${goalText} ${noun}`);
    if (!startWorkout(activity!, null, plan, { indoor, paceGoalS: shownGoal === "pace" ? goalValue : null })) {
      return Alert.alert("You already have a workout open", "Finish or discard it first.");
    }
    if (plan) {
      rememberStarted(plan);
      void enableCues().then((ok) => ok && refreshGuideCues());
    }
    openWorkout();
  }

  const yourPlans = (last || saved.length > 0) && (
    <View style={styles.section}>
      <SectionHeader title="Your plans" />
      <ListGroup>
        {last ? <ListRow inset title={`Repeat: ${last.title}`} subtitle={planSummary(last, miles)} divider={saved.length > 0} onPress={() => open(fresh(last))} /> : null}
        {saved.map((s, k) => (
          <ListRow key={s.id} inset title={s.name} subtitle={`Saved · ${planSummary(s.plan, miles)}`} divider={k < saved.length - 1} onPress={() => open(fresh(s.plan), s.id)} />
        ))}
      </ListGroup>
    </View>
  );

  const suggested = (
    <View style={styles.section}>
      <SectionHeader title={quick ? "Or follow a session" : "Suggested"} />
      <ListGroup>
        {templatesFor(activity).map((t, k, all) => {
          const r = memory.settings[t.id];
          const plan = fromTemplate(t, activity, newGuideId, r?.values, r?.moves);
          return (
            <ListRow
              key={t.id}
              inset
              title={t.label}
              subtitle={`${t.about}. ${planSummary(plan, miles)}`}
              divider={quick ? true : k < all.length - 1}
              accessibilityHint="Shows the plan, which you can change before starting"
              onPress={() => open(plan)}
            />
          );
        })}
        {quick ? <ListRow inset title="Build my own" subtitle="Your own steps: warm-ups, repeats, anything" divider={false} onPress={() => open(emptyPlan(activity, `My ${noun}`))} /> : null}
      </ListGroup>
    </View>
  );

  /** Starts a guided plan now (the yoga builder's Start). */
  function startPlan(plan: GuidePlan) {
    if (!startWorkout(plan.activity, null, plan)) return Alert.alert("You already have a workout open", "Finish or discard it first.");
    rememberStarted(plan);
    void enableCues().then((ok) => ok && refreshGuideCues());
    openWorkout();
  }

  if (activity === "yoga") {
    const flow = buildFlow(yoga.focus, yoga.minutes, yoga.level, newGuideId);
    const pick = (next: Partial<typeof yoga>) => {
      const v = { ...yoga, ...next };
      setYoga(v);
      rememberYoga(v);
    };
    return (
      <Screen header footer={<Button label={`Start ${yoga.minutes}-minute flow`} accessibilityHint="Starts the timer and the first pose" onPress={() => startPlan(flow)} />}>
        <Stack.Screen options={{ headerShown: true, title: label }} />
        <View style={styles.section}>
          <SectionHeader title="Build a flow" subtitle="Each pose is timed, with a cue for how to do it" />
          <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Focus">
            {YOGA_FOCUS.map((f) => (
              <Pill key={f.value} label={f.label} selected={yoga.focus === f.value} onPress={() => pick({ focus: f.value })} />
            ))}
          </View>
          <Segmented label="Length" options={YOGA_LENGTHS.map((m) => ({ value: m, label: `${m} min` }))} value={yoga.minutes} onChange={(m) => pick({ minutes: m })} />
          <Segmented label="Level" options={YOGA_LEVELS} value={yoga.level} onChange={(l) => pick({ level: l })} />
          <ListGroup>
            <ListRow
              inset
              divider={false}
              title={flow.title}
              subtitle={`${flow.steps.length} poses · ${planSummary(flow, miles).split(" · ")[0]} · ${flow.steps
                .slice(0, 3)
                .map((st) => st.label.replace(/ \(each side\)$/, ""))
                .join(", ")}…`}
              accessibilityHint="Shows every pose, which you can change before starting"
              onPress={() => open(flow)}
            />
          </ListGroup>
        </View>
        {yourPlans}
        {suggested}
        <ButtonRow>
          <Button
            label="Just start"
            variant="secondary"
            accessibilityHint="Starts the timer now, without a plan"
            onPress={() => {
              if (!startWorkout(activity)) return Alert.alert("You already have a workout open", "Finish or discard it first.");
              openWorkout();
            }}
          />
          <Button label="Build my own" variant="secondary" onPress={() => open(emptyPlan(activity, "My flow"))} />
        </ButtonRow>
      </Screen>
    );
  }

  if (quick) {
    return (
      <Screen header footer={<Button label={startLabel} accessibilityHint="Starts the timer now" onPress={startQuick} />}>
        <Stack.Screen options={{ headerShown: true, title: label }} />
        {places && (
          <View style={styles.block}>
            <Segmented
              label="Where"
              options={[
                { value: "out", label: places.outdoor },
                { value: "in", label: places.indoor },
              ]}
              value={indoor ? "in" : "out"}
              onChange={(v) => setIndoor(v === "in")}
            />
            <T variant="small" tone="textMuted">
              {placeHint(activity, indoor, health.connected)}
            </T>
          </View>
        )}

        <View style={styles.section}>
          <SectionHeader title="Goal" subtitle="Optional" />
          <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Goal">
            {goals.map((g) => (
              <Pill key={g} label={GOAL_LABEL[g]} selected={shownGoal === g} onPress={() => setGoal(g)} />
            ))}
          </View>
          {stepper && <SettingsCard params={[stepper.param]} values={{ goal: goalValue }} miles={miles} onChange={(_k, v) => setValues({ ...values, [shownGoal]: v })} />}
          {shownGoal === "pace" && (
            <T variant="small" tone="textMuted">
              Shown against your average pace from Phone GPS as you go.
            </T>
          )}
        </View>

        {yourPlans}
        {suggested}
      </Screen>
    );
  }

  return (
    <Screen
      header
      footer={
        <ButtonRow>
          <Button
            label="Just start"
            variant="secondary"
            accessibilityHint="Starts the timer now, without a plan"
            onPress={() => {
              if (!startWorkout(activity)) return Alert.alert("You already have a workout open", "Finish or discard it first.");
              openWorkout();
            }}
          />
          <Button label="Build my own" variant="secondary" onPress={() => open(emptyPlan(activity, `My ${label.toLowerCase()}`))} />
        </ButtonRow>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: label }} />
      <T variant="title" accessibilityRole="header">
        {QUESTION[activity] ?? "What are we doing today?"}
      </T>
      {yourPlans}
      {suggested}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  section: { gap: space.sm },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
