import { router, Stack, useLocalSearchParams } from "expo-router";
import { Linking, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { applyTo, openHowTo, type Target } from "@/features/strength/actions";
import { useDraft } from "@/features/strength/draft";
import { ExerciseDemo } from "@/features/strength/exercise-demo";
import { formGuide } from "@/features/strength/form";
import { alternativesFor, exerciseById, exerciseByName, MUSCLE_LABEL } from "@/features/strength/library";
import { addItem, replaceItem } from "@/features/strength/plan";
import { bestsFrom, progressSeries, sessionsOf, topSet } from "@/features/strength/records";
import { ProgressChart } from "@/features/strength/progress-chart";
import { goalOf } from "@/features/strength/setup";
import { newId, useStrength } from "@/features/strength/store";
import { buildItem, customItem, historyKey, roleFor } from "@/features/strength/templates";
import { formatSeconds, formatWeight, type WeightUnit } from "@/features/strength/units";
import { VIDEO_LICENSE, videoFor, wgerPage } from "@/features/strength/videos";
import { currentPlan } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { space } from "@/theme/tokens";

const EQUIPMENT_LABEL: Record<string, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbells",
  bench: "Bench",
  machine: "Machine",
  cable: "Cable",
  kettlebell: "Kettlebell",
  bar: "Pull-up bar",
};

const day = (at: number) => new Date(at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

function setText(s: { reps: number | null; seconds: number | null; weightKg: number | null }, unit: WeightUnit) {
  if (s.seconds != null) return formatSeconds(s.seconds);
  return s.weightKg ? `${formatWeight(s.weightKg, unit)} × ${s.reps ?? 0}` : `${s.reps ?? 0} reps`;
}

// One exercise, opened from a workout card, the picker or another exercise's alternatives: the
// demonstration, what it works, a few steps and the common mistakes, the person's own numbers (last
// time, bests, recent sessions; entered by them), and alternatives. Opened over the workout, so going
// back returns to it exactly as it was (the workout lives in the store, not in this screen). With
// `target`, a footer button adds it to that plan (or swaps it in for `swap`).
export default function ExerciseScreen() {
  const params = useLocalSearchParams<{ id?: string; name?: string; target?: string; swap?: string }>();
  const exercise = exerciseById(params.id) ?? (params.name ? exerciseByName(params.name) : undefined);
  const name = exercise?.name ?? params.name?.trim() ?? "Exercise";
  const target: Target | null = params.target === "live" || params.target === "draft" ? params.target : null;
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const draft = useDraft();
  const { workout } = useWorkout();
  const { unit } = strength;

  const plan = target === "draft" ? draft?.plan : target === "live" && workout ? currentPlan(workout) : null;
  const swapping = params.swap ? plan?.items.find((i) => i.id === params.swap) : undefined;
  const inPlan = !!exercise && !!plan?.items.some((i) => i.exerciseId === exercise.id);
  // The chart and the list show the same last eight workouts (the list is the chart's table view).
  const sessions = sessionsOf(strength.workouts, name, 8);
  const series = progressSeries(sessions);
  const best = bestsFrom(strength.workouts).get(historyKey(name));
  const guide = exercise ? formGuide(exercise) : null;
  const alternatives = exercise ? alternativesFor(exercise, strength.prefs.access).slice(0, 4) : [];
  const video = videoFor(exercise?.id);

  function choose() {
    const ctx = { level: strength.level, unit, history: strength.history, newId, goal: goalOf(strength.prefs.setup) };
    const item = exercise ? buildItem(exercise, roleFor(exercise), ctx) : customItem(name, sessions[0]?.sets.some((s) => s.seconds != null) ? "time" : "reps", ctx);
    applyTo(target!, (p) => (swapping ? replaceItem(p, swapping.id, item, newId) : addItem(p, item)));
    // Back past the picker too, to the plan or workout it was opened from.
    router.dismissTo(target === "live" ? "/workout" : "/strength-plan");
  }

  const footer =
    target && plan ? (
      <Button label={swapping ? `Swap in for ${swapping.name}` : inPlan ? "Add again" : "Add to workout"} onPress={choose} />
    ) : undefined;

  return (
    <Screen header footer={footer}>
      <Stack.Screen options={{ headerShown: true, title: "", presentation: "modal" }} />
      <ExerciseDemo exercise={exercise ?? null} onSearch={() => openHowTo(name)} />

      <View style={styles.heading}>
        <T variant="title" accessibilityRole="header">
          {name}
        </T>
        {exercise ? (
          <T variant="small" tone="textMuted">
            {[exercise.muscles.map((m) => MUSCLE_LABEL[m]).join(", "), exercise.equipment.length > 0 ? exercise.equipment.map((q) => EQUIPMENT_LABEL[q]).join(", ") : "No equipment"].join(" · ")}
          </T>
        ) : (
          <T variant="small" tone="textMuted">
            Your own exercise
          </T>
        )}
        {exercise?.tip ? <T variant="small">{exercise.tip}</T> : null}
      </View>

      {sessions.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Your numbers" subtitle="Entered by you" />
          <Card>
            <View style={styles.bests}>
              {best?.weightKg ? <Figure label="Heaviest" value={formatWeight(best.weightKg, unit)} /> : null}
              {best?.e1rmKg ? <Figure label="Estimated 1-rep max" value={formatWeight(Math.round(best.e1rmKg * 2) / 2, unit)} /> : null}
              {!best?.weightKg && best?.reps ? <Figure label="Most reps" value={String(best.reps)} /> : null}
              {best?.seconds ? <Figure label="Longest hold" value={formatSeconds(best.seconds)} /> : null}
              <Figure label={best?.sessions === 1 ? "Workout" : "Workouts"} value={String(best?.sessions ?? sessions.length)} />
            </View>
          </Card>
          {series ? <ProgressChart series={series} unit={unit} /> : null}
          <ListGroup>
            {sessions.map((s, k) => {
              const top = topSet(s.sets);
              return (
                <ListRow
                  key={s.at}
                  inset
                  title={day(s.at)}
                  subtitle={s.sets.map((x) => setText(x, unit)).join(", ")}
                  value={top ? setText(top, unit) : undefined}
                  divider={k < sessions.length - 1}
                />
              );
            })}
          </ListGroup>
          {best?.e1rmKg ? (
            <T variant="caption" tone="textMuted">
              Estimated 1-rep max uses the Epley formula on your sets of 12 reps or fewer. A guide, not a test.
            </T>
          ) : null}
        </View>
      )}

      {guide && (
        <View style={styles.section}>
          <SectionHeader title="How to do it" />
          <View style={styles.steps}>
            {guide.steps.map((step, k) => (
              <View key={step} style={styles.step}>
                <T variant="label" tone="accent" numeric style={styles.stepNumber}>
                  {k + 1}
                </T>
                <T style={styles.stepText}>{step}</T>
              </View>
            ))}
          </View>
        </View>
      )}

      {guide && guide.mistakes.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Common mistakes" />
          <View style={styles.steps}>
            {guide.mistakes.map((m) => (
              <T key={m} tone="textMuted">{`– ${m}`}</T>
            ))}
          </View>
        </View>
      )}

      {alternatives.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Alternatives" subtitle="Same movement or muscle, with your equipment" />
          <ListGroup>
            {alternatives.map((a, k) => (
              <ListRow
                key={a.id}
                inset
                title={a.name}
                subtitle={a.muscles.map((m) => MUSCLE_LABEL[m]).join(", ")}
                divider={k < alternatives.length - 1}
                onPress={() => router.push({ pathname: "/exercise", params: { id: a.id, ...(target ? { target } : {}), ...(params.swap ? { swap: params.swap } : {}) } })}
              />
            ))}
          </ListGroup>
        </View>
      )}

      {video ? (
        <T variant="caption" tone="textMuted">
          {`Video: “${video.wgerName}” by ${video.author}, from wger.de, ${VIDEO_LICENSE.name}${video.hostedMb != null ? ", re-encoded smaller for phones" : ""}. `}
          <T variant="caption" tone="accent" onPress={() => void Linking.openURL(wgerPage(video))} accessibilityRole="link">
            Source
          </T>
          {" · "}
          <T variant="caption" tone="accent" onPress={() => void Linking.openURL(VIDEO_LICENSE.url)} accessibilityRole="link">
            License
          </T>
        </T>
      ) : null}
    </Screen>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${label}, ${value}`}>
      <T variant="metric" numeric>
        {value}
      </T>
      <T variant="caption" tone="textMuted">
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.xs },
  section: { gap: space.sm },
  bests: { flexDirection: "row", flexWrap: "wrap", rowGap: space.md, columnGap: space.lg },
  figure: { minWidth: 96, gap: space.xxs },
  steps: { gap: space.sm },
  step: { flexDirection: "row", gap: space.sm },
  stepNumber: { width: 20 },
  stepText: { flex: 1 },
});
