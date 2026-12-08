import { router, Stack } from "expo-router";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { chooseAction } from "@/lib/action-sheet";
import { useSession } from "@/lib/session";
import { addStepFlow, applyGuide, stepMenu } from "@/features/guide/actions";
import { planSummary } from "@/features/guide/format";
import { updateStep } from "@/features/guide/model";
import { SettingsCard } from "@/features/guide/settings-card";
import { StepList } from "@/features/guide/step-list";
import { deletePlan, newGuideId, rememberStarted, savePlan, setGuideDraft, updateGuideDraft, useGuideMemory } from "@/features/guide/store";
import { rebuild, templateById } from "@/features/guide/templates";
import { refreshGuideCues, startWorkout } from "@/features/workout/store";
import { enableCues } from "@/features/guide/cues";
import { usesMiles } from "@/features/workout/tracking/track";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

// Step 2: the plan before it starts. A suggested session shows its settings (steppers) and, for circuits
// and flows, its moves; every step can be changed, moved or removed, and more added. Start begins the
// timer and the first step.
export default function PlanPreviewScreen() {
  const { session } = useSession();
  const { draft } = useGuideMemory(session!.user.id);
  const t = useTheme();
  const miles = usesMiles(Intl.DateTimeFormat().resolvedOptions().locale);

  if (!draft) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Plan" }} />
        <EmptyState title="No plan open" message="Choose a session first." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const { plan, savedId, indoor } = draft;
  const template = templateById(plan.templateId);

  function start() {
    if (!startWorkout(plan.activity, null, plan, { indoor })) {
      Alert.alert("You already have a workout open", "Finish or discard it first.");
      return;
    }
    if (plan.steps.length > 0) {
      rememberStarted(plan);
      // Lock-screen step cues need notifications: asked once, the first time a plan starts.
      void enableCues().then((ok) => ok && refreshGuideCues());
    }
    setGuideDraft(null);
    router.dismissAll();
    router.push("/workout");
  }

  function save() {
    const store = (name: string) => {
      const s = savePlan(name, plan);
      setGuideDraft({ plan: { ...plan, title: s.name }, savedId: s.id, indoor });
    };
    if (Platform.OS === "ios") Alert.prompt("Save this plan", "Find it next time under Your plans.", (name) => name?.trim() && store(name), "plain-text", plan.title);
    else {
      store(plan.title);
      Alert.alert("Plan saved", `"${plan.title}" is under Your plans.`);
    }
  }

  async function moveMenu(index: number) {
    const moves = plan.moves ?? [];
    const choice = await chooseAction(moves[index], [
      ...(index > 0 ? [{ label: "Move up", value: -1 as const }] : []),
      ...(index < moves.length - 1 ? [{ label: "Move down", value: 1 as const }] : []),
      { label: "Remove", value: 0 as const, destructive: true },
    ]);
    if (choice === null) return;
    const next = [...moves];
    if (choice === 0) next.splice(index, 1);
    else [next[index], next[index + choice]] = [next[index + choice], next[index]];
    updateGuideDraft((p) => rebuild(p, newGuideId, undefined, next));
  }

  return (
    <Screen header footer={<Button label="Start workout" accessibilityHint="Starts the timer and the first step" onPress={start} />}>
      <Stack.Screen options={{ headerShown: true, title: "" }} />
      <View style={styles.intro}>
        <T variant="title" accessibilityRole="header">
          {plan.title}
        </T>
        <T tone="textMuted">
          {plan.steps.length === 0
            ? "Add the steps you want to follow, or start and add them as you go."
            : `${planSummary(plan, miles)}. A starting point: change anything.`}
        </T>
      </View>

      {template && plan.values && (
        <SettingsCard params={template.params} values={plan.values} miles={miles} onChange={(key, value) => updateGuideDraft((p) => rebuild(p, newGuideId, { [key]: value }))} />
      )}

      {template && plan.moves && (
        <View style={styles.section}>
          <SectionHeader title={plan.activity === "yoga" ? "Poses" : "Moves"} action={{ label: "Add", onPress: () => router.push({ pathname: "/guide-moves", params: { target: "draft" } }) }} />
          <ListGroup>
            {plan.moves.map((m, i) => (
              <ListRow
                key={`${m}-${i}`}
                inset
                title={m}
                divider={i < plan.moves!.length - 1}
                chevron={false}
                trailing={
                  <Pressable accessibilityRole="button" accessibilityLabel={`Options for ${m}`} hitSlop={8} onPress={() => void moveMenu(i)} style={styles.menu}>
                    <Icon name="ellipsis" size={18} color={t.color.textMuted} />
                  </Pressable>
                }
              />
            ))}
          </ListGroup>
        </View>
      )}

      {plan.steps.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Steps" subtitle={template ? "Changing a single step makes this your own plan." : undefined} />
          <StepList
            steps={plan.steps}
            miles={miles}
            mode="plan"
            onTarget={(id, target) => applyGuide("draft", (p) => updateStep(p, id, { target }))}
            onMenu={(s) => void stepMenu("draft", plan, s, 0)}
          />
        </View>
      )}

      <Button label={plan.activity === "hiit" || plan.activity === "yoga" ? (plan.activity === "yoga" ? "Add pose" : "Add move") : "Add step"} variant="secondary" onPress={() => void addStepFlow("draft", plan)} />
      {plan.steps.length > 0 && <Button label={savedId ? "Update saved plan" : "Save this plan"} variant="ghost" onPress={save} />}
      {savedId && (
        <Button
          label="Delete this saved plan"
          variant="destructiveGhost"
          onPress={() =>
            Alert.alert("Delete this saved plan?", "Your past workouts aren't affected.", [
              { text: "Keep", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                  deletePlan(savedId);
                  setGuideDraft({ plan, savedId: null, indoor });
                },
              },
            ])
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs },
  section: { gap: space.sm },
  menu: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
});
