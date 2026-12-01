import { router, Stack } from "expo-router";
import { Alert, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { useSession } from "@/lib/session";
import { setDraft } from "@/features/strength/draft";
import { repeatPlan } from "@/features/strength/history";
import { ACCESS, type Access } from "@/features/strength/library";
import { asRoutine } from "@/features/strength/plan";
import { EMPTY_PLAN } from "@/features/strength/session";
import { newId, savePrefs, useStrength } from "@/features/strength/store";
import { FOCUS_GROUPS, FOCUSES, suggestWorkout, type Level } from "@/features/strength/templates";
import { startWorkout } from "@/features/workout/store";
import { space } from "@/theme/tokens";

const LEVELS: readonly { value: Level; label: string }[] = [
  { value: "new", label: "Getting started" },
  { value: "experienced", label: "Experienced" },
];

const dayLabel = (at: number) => new Date(at).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

// Strength step 1: what to train. Pick a focus for a suggested workout, repeat your last one or a saved
// routine, or build your own. Nothing here starts the timer except "Just start".
export default function StrengthScreen() {
  const { session } = useSession();
  const s = useStrength(session!.user.id);
  const ctx = { level: s.level, unit: s.unit, history: s.history, newId };
  const last = s.workouts[0];

  const open = (plan: Parameters<typeof setDraft>[0]) => {
    setDraft(plan);
    router.push("/strength-plan");
  };

  return (
    <Screen
      header
      footer={
        <ButtonRow>
          <Button
            label="Just start"
            variant="secondary"
            accessibilityHint="Starts the timer now. Add exercises as you go."
            onPress={() => {
              if (!startWorkout("strength", EMPTY_PLAN)) return Alert.alert("You already have a workout open", "Finish or discard it first.");
              router.dismissAll();
              router.push("/workout");
            }}
          />
          <Button label="Build my own" variant="secondary" onPress={() => open({ plan: { title: "My workout", focus: null, items: [] }, routineId: null })} />
        </ButtonRow>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Strength" }} />
      <View style={styles.intro}>
        <T variant="title" accessibilityRole="header">
          What are we training today?
        </T>
        <T tone="textMuted">Pick a focus for a suggested workout you can change. The timer starts when you do.</T>
      </View>

      <View style={styles.setup}>
        <Segmented<Access> label="Equipment" options={ACCESS} value={s.prefs.access} onChange={(access) => savePrefs({ access })} />
        <Segmented<Level> label="Experience" options={LEVELS} value={s.level} onChange={(level) => savePrefs({ level })} />
      </View>

      {(last || s.routines.length > 0) && (
        <View style={styles.section}>
          <SectionHeader title="Your workouts" />
          <ListGroup>
            {last ? (
              <ListRow
                inset
                title="Repeat last workout"
                subtitle={`${dayLabel(last.at)} · ${last.exercises.map((e) => e.name).slice(0, 3).join(", ")}${last.exercises.length > 3 ? "…" : ""}`}
                divider={s.routines.length > 0}
                onPress={() => open({ plan: repeatPlan(last, ctx), routineId: null })}
              />
            ) : null}
            {s.routines.map((r, k) => (
              <ListRow
                key={r.id}
                inset
                title={r.name}
                subtitle={`Saved routine · ${r.plan.items.length} ${r.plan.items.length === 1 ? "exercise" : "exercises"}`}
                divider={k < s.routines.length - 1}
                onPress={() => open({ plan: asRoutine(r.plan, newId), routineId: r.id })}
              />
            ))}
          </ListGroup>
        </View>
      )}

      {FOCUS_GROUPS.map((g) => {
        const list = FOCUSES.filter((f) => f.group === g.id);
        return (
          <View key={g.id} style={styles.section}>
            <SectionHeader title={g.title} />
            <ListGroup>
              {list.map((f, k) => (
                <ListRow
                  key={f.id}
                  inset
                  title={f.label}
                  subtitle={f.summary}
                  divider={k < list.length - 1}
                  accessibilityHint="Shows a suggested workout you can change"
                  onPress={() => open({ plan: suggestWorkout(f, s.prefs.access, ctx), routineId: null })}
                />
              ))}
            </ListGroup>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs },
  setup: { gap: space.md },
  section: { gap: space.sm },
});
