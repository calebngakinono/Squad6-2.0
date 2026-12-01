import { router, Stack, useLocalSearchParams } from "expo-router";
import { Alert, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { planSummary } from "@/features/guide/format";
import type { GuidePlan } from "@/features/guide/model";
import { newGuideId, setGuideDraft, useGuideMemory } from "@/features/guide/store";
import { canPlan, emptyPlan, fromTemplate, templatesFor } from "@/features/guide/templates";
import { ACTIVITIES, activityInfo, type Activity } from "@/features/workout/machine";
import { startWorkout } from "@/features/workout/store";
import { usesMiles } from "@/features/workout/tracking/track";
import { space } from "@/theme/tokens";

const QUESTION: Partial<Record<Activity, string>> = {
  run: "What kind of run today?",
  walk: "What kind of walk today?",
  hike: "How are you hiking today?",
  cycle: "What kind of ride today?",
  swim: "What kind of swim today?",
  hiit: "Which circuit today?",
  indoor_cardio: "What kind of session today?",
  yoga: "Which flow today?",
};

// Step 1 for every activity except Strength (which has its own planner) and Other: follow a suggested
// session, repeat or reuse one of yours, build your own, or just start. Nothing starts the timer here
// except "Just start".
export default function PlanWorkoutScreen() {
  const { activity: raw } = useLocalSearchParams<{ activity?: string }>();
  const activity = ACTIVITIES.find((a) => a.value === raw)?.value;
  const { session } = useSession();
  const { memory } = useGuideMemory(session!.user.id);
  const miles = usesMiles(Intl.DateTimeFormat().resolvedOptions().locale);

  if (!activity || !canPlan(activity)) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Plan" }} />
        <EmptyState title="Nothing to plan" message="This activity starts straight away." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const label = activityInfo(activity).label;
  const last = memory.last[activity];
  const saved = memory.saved.filter((s) => s.plan.activity === activity);
  const open = (plan: GuidePlan, savedId: string | null = null) => {
    setGuideDraft({ plan, savedId });
    router.push("/plan-preview");
  };
  const fresh = (plan: GuidePlan): GuidePlan => ({ ...plan, steps: plan.steps.map((s) => ({ ...s, id: newGuideId() })) });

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
              router.dismissAll();
              router.push("/workout");
            }}
          />
          <Button label="Build my own" variant="secondary" onPress={() => open(emptyPlan(activity, `My ${label.toLowerCase()}`))} />
        </ButtonRow>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: label }} />
      <View style={styles.intro}>
        <T variant="title" accessibilityRole="header">
          {QUESTION[activity] ?? "What are we doing today?"}
        </T>
        <T tone="textMuted">Pick a session to follow and change anything you like. The timer starts when you do.</T>
      </View>

      {(last || saved.length > 0) && (
        <View style={styles.section}>
          <SectionHeader title="Your plans" />
          <ListGroup>
            {last ? (
              <ListRow inset title={`Repeat: ${last.title}`} subtitle={planSummary(last, miles)} divider={saved.length > 0} onPress={() => open(fresh(last))} />
            ) : null}
            {saved.map((s, k) => (
              <ListRow key={s.id} inset title={s.name} subtitle={`Saved · ${planSummary(s.plan, miles)}`} divider={k < saved.length - 1} onPress={() => open(fresh(s.plan), s.id)} />
            ))}
          </ListGroup>
        </View>
      )}

      <View style={styles.section}>
        <SectionHeader title="Suggested" />
        <ListGroup>
          {templatesFor(activity).map((t, k, all) => {
            const remembered = memory.settings[t.id];
            const plan = fromTemplate(t, activity, newGuideId, remembered?.values, remembered?.moves);
            return (
              <ListRow
                key={t.id}
                inset
                title={t.label}
                subtitle={`${t.about}. ${planSummary(plan, miles)}`}
                divider={k < all.length - 1}
                accessibilityHint="Shows the plan, which you can change before starting"
                onPress={() => open(plan)}
              />
            );
          })}
        </ListGroup>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs },
  section: { gap: space.sm },
});
