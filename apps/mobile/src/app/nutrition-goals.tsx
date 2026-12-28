import { ACTIVITY_LEVELS, CALORIE_LIMITS, NUTRITION_GOALS, nutritionGoalsSchema, type ActivityLevel, type NutritionGoal, type NutritionGoals } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextField } from "@/components/text-field";
import { useSession } from "@/lib/session";
import { loadMyProgress } from "@/features/progress/api";
import { saveGoals, setPrefs, useDiary, type Prefs } from "@/features/nutrition/diary";
import { activityFromDays, GOAL_LABEL, macroCalories, suggestTargets, type Body } from "@/features/nutrition/model";
import { Figure } from "@/features/nutrition/ui";
import { NutritionAccessSection } from "@/features/nutrition/access";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";

// Daily targets. Pick a goal; with a few optional details (sex, birth year, height, weight, activity) the
// app suggests targets from a standard formula, and every number stays editable. Activity starts from
// the workouts a week set in onboarding. Moderate on purpose: no crash diets, never under 1,200 kcal.
// Private: nothing here is shared.

const ACTIVITY_LABEL: Record<ActivityLevel, string> = { light: "Light", moderate: "Moderate", active: "Active", very_active: "Very active" };
const ACTIVITY_OPTIONS = ACTIVITY_LEVELS.map((a) => ({ value: a, label: ACTIVITY_LABEL[a] }));
const SEX_OPTIONS = [
  { value: "female" as const, label: "Female" },
  { value: "male" as const, label: "Male" },
];

export default function NutritionGoalsScreen() {
  const { session } = useSession();
  const diary = useDiary(session!.user.id);
  if (!diary.goals && !diary.goalsLoaded) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Daily targets" }} />
        <Loading label="Loading your targets" fill />
      </Screen>
    );
  }
  return <GoalsForm initial={diary.goals} prefs={diary.prefs} />;
}

const text = (n: number | null | undefined) => (n == null ? "" : String(n));
const num = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" || !Number.isFinite(n) ? null : n;
};

function GoalsForm({ initial, prefs }: { initial: NutritionGoals | null; prefs: Prefs }) {
  const t = useTheme();
  const [goal, setGoal] = useState<NutritionGoal>(initial?.goal ?? "maintain");
  const [sex, setSex] = useState<"female" | "male" | null>(initial?.sex ?? null);
  const [birthYear, setBirthYear] = useState(text(initial?.birth_year));
  const [height, setHeight] = useState(text(initial?.height_cm));
  const [weight, setWeight] = useState(text(initial?.weight_kg));
  const [activity, setActivity] = useState<ActivityLevel | null>(initial?.activity ?? null);
  const [calories, setCalories] = useState(text(initial?.calories));
  const [protein, setProtein] = useState(text(initial?.protein_g));
  const [carbs, setCarbs] = useState(text(initial?.carbs_g));
  const [fat, setFat] = useState(text(initial?.fat_g));
  const [water, setWater] = useState(text(initial?.water_ml ?? 2000));
  const [method, setMethod] = useState<"suggested" | "custom">(initial?.method ?? "suggested");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Activity starts from the workouts a week chosen in onboarding, when it hasn't been set here.
  useEffect(() => {
    if (initial?.activity) return;
    loadMyProgress().then(
      (p) => setActivity((a) => a ?? activityFromDays(p?.weekly_goal ?? null)),
      () => {},
    );
  }, [initial?.activity]);

  const year = num(birthYear);
  const body: Body | null =
    sex && year && num(height) && num(weight) && activity
      ? { sex, age: new Date().getFullYear() - year, heightCm: num(height)!, weightKg: num(weight)!, activity }
      : null;
  const validBody = body && body.age >= 16 && body.age <= 100 && body.heightCm >= 100 && body.heightCm <= 250 && body.weightKg >= 30 && body.weightKg <= 300;
  const suggestion = validBody ? suggestTargets(goal, body) : null;
  const tooYoung = body !== null && body.age < 16;

  function useSuggestion() {
    if (!suggestion) return;
    setCalories(String(suggestion.calories));
    setProtein(String(suggestion.protein_g));
    setCarbs(String(suggestion.carbs_g));
    setFat(String(suggestion.fat_g));
    setMethod("suggested");
    setError(null);
  }

  const edit = (set: (s: string) => void) => (s: string) => {
    set(s);
    setMethod("custom");
  };

  const macroKcal = macroCalories({ protein_g: num(protein) ?? 0, carbs_g: num(carbs) ?? 0, fat_g: num(fat) ?? 0 });
  const kcal = num(calories);
  const mismatch = kcal !== null && macroKcal > 0 && Math.abs(macroKcal - kcal) > kcal * 0.1;

  async function save() {
    const parsed = nutritionGoalsSchema.safeParse({
      goal,
      calories: kcal === null ? null : Math.round(kcal),
      protein_g: Math.round(num(protein) ?? 0),
      carbs_g: Math.round(num(carbs) ?? 0),
      fat_g: Math.round(num(fat) ?? 0),
      method,
      sex,
      birth_year: year ? Math.round(year) : null,
      height_cm: num(height),
      weight_kg: num(weight),
      activity,
      water_ml: prefs.water ? (num(water) === null ? null : Math.round(num(water)!)) : (initial?.water_ml ?? null),
    });
    if (!parsed.success) {
      if (kcal === null || kcal < CALORIE_LIMITS.min || kcal > CALORIE_LIMITS.max) return setError(`Calories should be between ${CALORIE_LIMITS.min.toLocaleString()} and ${CALORIE_LIMITS.max.toLocaleString()}.`);
      if (prefs.water && parsed.error.issues.some((i) => i.path[0] === "water_ml")) return setError("Water target should be between 500 and 6,000 ml.");
      return setError("Check the details: one of them is out of range.");
    }
    setBusy(true);
    try {
      await saveGoals(parsed.data);
      router.back();
    } catch {
      setError("Couldn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      header
      footer={
        <>
          <Button label="Save targets" busy={busy} onPress={() => void save()} />
          <Button label="Answer the questions again" variant="ghost" disabled={busy} onPress={() => router.replace("/nutrition-setup")} />
        </>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Daily targets" }} />

      <View style={styles.section}>
        <SectionHeader title="Your goal" />
        <View style={styles.choices}>
          {NUTRITION_GOALS.map((g) => (
            <Choice key={g} label={GOAL_LABEL[g].label} detail={GOAL_LABEL[g].detail} selected={goal === g} onPress={() => setGoal(g)} radio />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="About you" subtitle="Optional. Used only to suggest targets, and never shared." />
        <PillGroup label="Sex, for the formula" options={SEX_OPTIONS} value={sex} onChange={setSex} />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField label="Birth year" value={birthYear} onChangeText={setBirthYear} keyboardType="number-pad" maxLength={4} placeholder="1995" />
          </View>
          <View style={styles.flex}>
            <TextField label="Height" value={height} onChangeText={setHeight} keyboardType="decimal-pad" placeholder="cm" />
          </View>
          <View style={styles.flex}>
            <TextField label="Weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="kg" />
          </View>
        </View>
        <PillGroup label="How active you are" options={ACTIVITY_OPTIONS} value={activity} onChange={setActivity} />
        {tooYoung ? <Notice tone="info" message="Suggested targets are for adults. Set your own numbers with a parent, coach or doctor." /> : null}
        {suggestion ? (
          <View style={[styles.suggestion, { backgroundColor: t.color.surface }]}>
            <T variant="heading" tone="textMuted">
              Suggested for {GOAL_LABEL[goal].label.toLowerCase()}
            </T>
            <Figure size={64}>{suggestion.calories.toLocaleString()}</Figure>
            <T variant="small" tone="textMuted" numeric>
              {`kcal · Protein ${suggestion.protein_g} g · Carbs ${suggestion.carbs_g} g · Fat ${suggestion.fat_g} g`}
            </T>
            <Button label="Use these" variant="secondary" onPress={useSuggestion} />
          </View>
        ) : null}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Targets" subtitle="Change any number. They're a starting point, not a rule." />
        <TextField label="Calories" value={calories} onChangeText={edit(setCalories)} keyboardType="number-pad" placeholder="kcal" />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField label="Protein" value={protein} onChangeText={edit(setProtein)} keyboardType="number-pad" placeholder="g" />
          </View>
          <View style={styles.flex}>
            <TextField label="Carbs" value={carbs} onChangeText={edit(setCarbs)} keyboardType="number-pad" placeholder="g" />
          </View>
          <View style={styles.flex}>
            <TextField label="Fat" value={fat} onChangeText={edit(setFat)} keyboardType="number-pad" placeholder="g" />
          </View>
        </View>
        {mismatch ? (
          <T variant="small" tone="warning">
            {`Protein, carbs and fat add up to about ${Math.round(macroKcal).toLocaleString()} kcal.`}
          </T>
        ) : null}
        {error ? <Notice message={error} /> : null}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Also show" subtitle="Optional. Logging food comes first; turn these on if they help." />
        <View style={styles.choices}>
          <Choice label="Water" detail="A glass at a time, toward a daily target" selected={prefs.water} onPress={() => setPrefs({ water: !prefs.water })} />
          {prefs.water ? <TextField label="Water target" value={water} onChangeText={setWater} keyboardType="number-pad" placeholder="ml" helper="2,000 ml is a common starting point." /> : null}
          <Choice label="Weight" detail="Log it when you like; see the trend, never a judgement" selected={prefs.weight} onPress={() => setPrefs({ weight: !prefs.weight })} />
        </View>
      </View>

      <NutritionAccessSection />

      <T variant="caption" tone="textMuted">
        Suggestions use the Mifflin-St Jeor formula and an activity factor. They are estimates, not medical advice. If you’re pregnant, have a health condition or a history of disordered eating, check with a professional before setting targets.
      </T>
    </Screen>
  );
}

/** A labelled single choice that can start with nothing chosen. */
function PillGroup<V extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: V; label: string }[]; value: V | null; onChange: (v: V) => void }) {
  return (
    <View style={styles.pillGroup} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <T variant="label">{label}</T>
      <View style={styles.pills}>
        {options.map((o) => (
          <Pill key={o.value} label={o.label} selected={value === o.value} onPress={() => onChange(o.value)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pillGroup: { gap: space.sm },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  section: { gap: layout.headingGap },
  choices: { gap: space.xs },
  row: { flexDirection: "row", gap: space.sm },
  flex: { flex: 1 },
  suggestion: { borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.sm },
});
