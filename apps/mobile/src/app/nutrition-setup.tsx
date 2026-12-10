import { ACTIVITY_LEVELS, NUTRITION_GOALS, type ActivityLevel, type NutritionGoal } from "@squad-six/shared";
import { useUnitSystem } from "@/features/settings/units";
import { router, Stack } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight } from "react-native-reanimated";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { useCountUp } from "@/components/count-up";
import { Ring } from "@/components/ring";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { OnboardingHeader, StepHeading } from "@/features/onboarding/layouts";
import { loadMyProgress } from "@/features/progress/api";
import { saveGoals, useDiary } from "@/features/nutrition/diary";
import { activityFromDays, cmToIn, explainTargets, feetText, GOAL_LABEL, inToCm, kgToLb, lbToKg, suggestTargets, type Body, type Targets, parseFeet } from "@/features/nutrition/model";
import { Ruler } from "@/features/nutrition/ruler";
import { useTheme } from "@/theme/theme";
import { motion, space } from "@/theme/tokens";

// Get started with Nutrition: a few questions, one per screen (goal, the formula's sex, age, height,
// weight, activity), then the daily target revealed with how it was worked out. Activity starts from the
// workouts a week chosen in onboarding. Everything is editable afterwards and private. The suggestion is
// an estimate from a standard formula, never medical advice, and never goes under 1,200 kcal.

type Step = "goal" | "sex" | "age" | "height" | "weight" | "activity" | "result";
const STEPS: Step[] = ["goal", "sex", "age", "height", "weight", "activity", "result"];

const ACTIVITY: Record<ActivityLevel, { label: string; detail: string }> = {
  light: { label: "Lightly active", detail: "0–2 workouts a week, mostly sitting" },
  moderate: { label: "Moderately active", detail: "3–4 workouts a week" },
  active: { label: "Active", detail: "5 workouts a week" },
  very_active: { label: "Very active", detail: "6 or more hard sessions a week" },
};

export default function NutritionSetupScreen() {
  const { session } = useSession();
  const diary = useDiary(session!.user.id);
  const g = diary.goals;
  const [step, setStep] = useState<Step>("goal");
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [goal, setGoal] = useState<NutritionGoal | null>(g?.goal ?? null);
  const [sex, setSex] = useState<"female" | "male" | null>(g?.sex ?? null);
  const [age, setAge] = useState(g?.birth_year ? new Date().getFullYear() - g.birth_year : 30);
  const [heightCm, setHeightCm] = useState(g?.height_cm ?? 170);
  const [weightKg, setWeightKg] = useState(g?.weight_kg ?? 70);
  // Start in the app's units (Settings > Units, US by default); the toggles change only this setup.
  const units = useUnitSystem();
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">(units === "us" ? "ft" : "cm");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">(units === "us" ? "lb" : "kg");
  const [activity, setActivity] = useState<ActivityLevel | null>(g?.activity ?? null);
  const [fromOnboarding, setFromOnboarding] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Activity starts from the workouts a week chosen in onboarding.
  useEffect(() => {
    loadMyProgress(new Date().getFullYear()).then(
      (p) => {
        if (p?.weekly_goal == null) return;
        setFromOnboarding(p.weekly_goal);
        setActivity((a) => a ?? activityFromDays(p.weekly_goal));
      },
      () => {},
    );
  }, []);

  const index = STEPS.indexOf(step);
  const body: Body | null = sex && activity ? { sex, age, heightCm, weightKg, activity } : null;
  const answered = step === "goal" ? !!goal : step === "sex" ? !!sex : step === "activity" ? !!activity : true;

  function go(to: Step, way: "forward" | "back" = "forward") {
    clearTimeout(timer.current);
    setDirection(way);
    setStep(to);
  }
  const next = () => {
    const to = STEPS[index + 1];
    if (to) go(to);
  };
  const back = () => (index > 0 ? go(STEPS[index - 1], "back") : router.back());
  /** One-tap answers move on after a beat, so the choice is seen first. */
  const picked = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(next, 320);
  };

  async function save(t: Targets, then: "diary" | "adjust") {
    if (!goal || !body) return;
    setBusy(true);
    setError(null);
    try {
      await saveGoals({
        goal,
        calories: t.calories,
        protein_g: t.protein_g,
        carbs_g: t.carbs_g,
        fat_g: t.fat_g,
        method: "suggested",
        sex: body.sex,
        birth_year: new Date().getFullYear() - body.age,
        height_cm: body.heightCm,
        weight_kg: body.weightKg,
        activity: body.activity,
        water_ml: g?.water_ml ?? null,
      });
      haptic.success();
      if (then === "adjust") router.replace("/nutrition-goals");
      else router.back();
    } catch {
      setError("Couldn't save. Check your connection and try again.");
      setBusy(false);
    }
  }

  const entering = (direction === "back" ? FadeInLeft : FadeInRight)
    .delay(motion.duration.instant)
    .springify()
    .damping(motion.spring.settle.damping + 8)
    .stiffness(motion.spring.settle.stiffness + 40);
  const exiting = (direction === "back" ? FadeOutRight : FadeOutLeft).duration(motion.duration.fast).easing(Easing.out(Easing.quad));

  const targets = goal && body ? suggestTargets(goal, body) : null;
  const footer =
    step === "result" && targets ? (
      <>
        <Button label="Start logging" busy={busy} onPress={() => void save(targets, "diary")} />
        <Button label="Adjust the numbers" variant="ghost" disabled={busy} onPress={() => void save(targets, "adjust")} />
      </>
    ) : (
      <Button label={step === "activity" ? "See my target" : "Continue"} disabled={!answered} onPress={next} />
    );

  return (
    <Screen footer={footer}>
      <Stack.Screen options={{ headerShown: false }} />
      <OnboardingHeader value={index + 1} total={STEPS.length} onBack={back} />
      <Animated.View key={step} entering={entering} exiting={exiting} style={styles.body}>
        {step === "goal" ? (
          <>
            <StepHeading title="What do you want from your food?" />
            <Options>
              {NUTRITION_GOALS.map((v) => (
                <Choice key={v} radio label={GOAL_LABEL[v].label} detail={GOAL_LABEL[v].detail} selected={goal === v} onPress={() => (setGoal(v), picked())} />
              ))}
            </Options>
          </>
        ) : step === "sex" ? (
          <>
            <StepHeading title="Which formula fits you?" body="The standard calorie formula has a female and a male version. Pick the one closest to your body." />
            <Options>
              <Choice radio label="Female" selected={sex === "female"} onPress={() => (setSex("female"), picked())} />
              <Choice radio label="Male" selected={sex === "male"} onPress={() => (setSex("male"), picked())} />
            </Options>
          </>
        ) : step === "age" ? (
          <>
            <StepHeading title="How old are you?" body="For ages 16 and up. Younger? Set targets with a parent, coach or doctor." />
            <Ruler label="Age" min={16} max={90} step={1} major={5} value={age} onChange={setAge} format={(v) => String(v)} unit="years" />
          </>
        ) : step === "height" ? (
          <>
            <StepHeading title="How tall are you?" />
            <Units options={["cm", "ft"]} value={heightUnit} onChange={setHeightUnit} />
            {heightUnit === "cm" ? (
              <Ruler key="cm" label="Height" min={120} max={230} step={1} value={Math.round(heightCm)} onChange={setHeightCm} format={(v) => String(v)} unit="cm" />
            ) : (
              <Ruler key="ft" label="Height" min={48} max={90} step={1} major={12} value={cmToIn(heightCm)} onChange={(v) => setHeightCm(inToCm(v))} format={feetText} parse={parseFeet} />
            )}
          </>
        ) : step === "weight" ? (
          <>
            <StepHeading title="What do you weigh?" body="Only you see this. It sets your protein and your estimate." />
            <Units options={["kg", "lb"]} value={weightUnit} onChange={setWeightUnit} />
            {weightUnit === "kg" ? (
              <Ruler key="kg" label="Weight" min={35} max={250} step={0.5} value={Math.round(weightKg * 2) / 2} onChange={setWeightKg} format={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))} unit="kg" />
            ) : (
              <Ruler key="lb" label="Weight" min={77} max={550} step={1} value={kgToLb(weightKg)} onChange={(v) => setWeightKg(lbToKg(v))} format={(v) => String(v)} unit="lb" />
            )}
          </>
        ) : step === "activity" ? (
          <>
            <StepHeading
              title="How active are you?"
              body={fromOnboarding ? `We started from the ${fromOnboarding} workouts a week you chose when you joined. Change it if your days are busier.` : undefined}
            />
            <Options>
              {ACTIVITY_LEVELS.map((a) => (
                <Choice key={a} radio label={ACTIVITY[a].label} detail={ACTIVITY[a].detail} selected={activity === a} onPress={() => (setActivity(a), picked())} />
              ))}
            </Options>
          </>
        ) : goal && body && targets ? (
          <Result goal={goal} body={body} targets={targets} error={error} />
        ) : null}
      </Animated.View>
    </Screen>
  );
}

function Options({ children }: { children: ReactNode }) {
  return (
    <View style={styles.options} accessibilityRole="radiogroup">
      {children}
    </View>
  );
}

function Units<U extends string>({ options, value, onChange }: { options: readonly U[]; value: U; onChange: (u: U) => void }) {
  return (
    <View style={styles.units} accessibilityRole="radiogroup" accessibilityLabel="Units">
      {options.map((o) => (
        <Pill key={o} label={o} selected={value === o} onPress={() => onChange(o)} />
      ))}
    </View>
  );
}

/**
 * The reveal: a ring fills while the three parts of the calculation appear in turn (what you burn, your
 * goal, protein), then the daily target counts up and the macro rings sweep in. The steps shown are the
 * real calculation; the pause is only long enough to read them.
 */
function Result({ goal, body, targets, error }: { goal: NutritionGoal; body: Body; targets: Targets; error: string | null }) {
  const t = useTheme();
  const [revealed, setRevealed] = useState(false);
  const explained = explainTargets(goal, body);
  useEffect(() => {
    const id = setTimeout(() => {
      setRevealed(true);
      haptic.success();
    }, 1500);
    return () => clearTimeout(id);
  }, []);

  if (!revealed) {
    return (
      <View style={styles.building} accessibilityLiveRegion="polite">
        <Ring size={132} stroke={10} progress={1} color={t.color.accentText} track={t.color.track} />
        <T variant="title" align="center">
          Working out your target
        </T>
        <View style={styles.lines}>
          {explained.lines.map((line, i) => (
            <Animated.View key={line} entering={FadeIn.delay(250 + i * 380).duration(motion.duration.base)}>
              <T variant="body" tone="textMuted" align="center">
                {line}
              </T>
            </Animated.View>
          ))}
        </View>
      </View>
    );
  }

  const macros = [
    { label: "Protein", grams: targets.protein_g, kcal: targets.protein_g * 4 },
    { label: "Carbs", grams: targets.carbs_g, kcal: targets.carbs_g * 4 },
    { label: "Fat", grams: targets.fat_g, kcal: targets.fat_g * 9 },
  ];
  return (
    <View style={styles.result}>
      <Animated.View entering={FadeInDown.springify().damping(motion.spring.settle.damping + 4)} style={styles.board}>
        <T variant="heading" tone="textMuted">
          Your daily target · {GOAL_LABEL[goal].label.toLowerCase()}
        </T>
        <Calories value={targets.calories} />
        <T variant="heading" tone="textMuted">
          calories a day
        </T>
      </Animated.View>
      <View style={styles.rings}>
        {macros.map((m, i) => (
          <Animated.View key={m.label} entering={FadeInDown.delay(120 + i * motion.stagger * 2).springify().damping(motion.spring.settle.damping + 4)} style={styles.ringCell}>
            <Ring size={88} stroke={8} progress={m.kcal / targets.calories} delay={240 + i * 140} color={t.color.accentText} track={t.color.track}>
              <T variant="label" numeric>
                {`${m.grams}g`}
              </T>
            </Ring>
            <T variant="small" tone="textMuted">
              {m.label}
            </T>
          </Animated.View>
        ))}
      </View>
      <Animated.View entering={FadeIn.delay(520).duration(motion.duration.slow)} style={styles.lines}>
        {explained.lines.map((line) => (
          <T key={line} variant="small" tone="textMuted">
            {line}
          </T>
        ))}
        <T variant="caption" tone="textMuted">
          From the Mifflin-St Jeor formula and an activity factor: an estimate, not medical advice. If you’re pregnant, have a health condition or a history of disordered eating, check with a professional first.
        </T>
      </Animated.View>
      {error ? (
        <T variant="small" tone="danger">
          {error}
        </T>
      ) : null}
    </View>
  );
}

function Calories({ value }: { value: number }) {
  const shown = useCountUp(value.toLocaleString());
  return (
    <T variant="display" numeric maxFontSizeMultiplier={1.2} style={styles.calories} accessibilityLabel={`${value} calories a day`}>
      {shown}
    </T>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xl },
  options: { gap: space.sm },
  units: { flexDirection: "row", gap: space.sm, alignSelf: "center" },
  building: { alignItems: "center", gap: space.lg, paddingTop: space.xl },
  lines: { gap: space.sm },
  result: { gap: space.lg },
  board: { gap: space.xs },
  calories: { fontSize: 96, lineHeight: 98, letterSpacing: -1 },
  rings: { flexDirection: "row", justifyContent: "space-between" },
  ringCell: { alignItems: "center", gap: space.sm, flex: 1 },
});
