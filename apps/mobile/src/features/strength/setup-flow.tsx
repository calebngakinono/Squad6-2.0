import { Stack } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { NumberedItems, OnboardingHeader, StepHeading } from "@/features/onboarding/layouts";
import { NumberKeys } from "@/features/onboarding/step-input";
import { motion, space } from "@/theme/tokens";
import {
  ACCESS_CHOICES,
  DAY_OPTIONS,
  GOALS,
  goalLabel,
  isAnswered,
  LEVEL_CHOICES,
  planSessions,
  stepPath,
  type Answers,
  type StepId,
} from "./setup";
import { FOCUS_GROUPS, FOCUSES } from "./templates";

type Props = {
  initial: Answers;
  /** Ask only what to train today (from the ready screen); the saved setup stays as it is. */
  todayOnly?: boolean;
  /** Back from the first question. */
  onCancel: () => void;
  onDone: (answers: Answers) => void;
};

// The strength setup questions, one per screen in the onboarding's style: a back button and progress bar
// at the top, big answer rows, Continue pinned at the bottom. A one-tap answer moves on by itself.
export function SetupFlow({ initial, todayOnly = false, onCancel, onDone }: Props) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const [stepId, setStepId] = useState<StepId>(stepPath(initial, todayOnly)[0]);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const path = stepPath(answers, todayOnly);
  const index = path.indexOf(stepId);
  const answered = isAnswered(stepId, answers);

  function go(id: StepId, way: "forward" | "back" = "forward") {
    clearTimeout(timer.current);
    setDirection(way);
    setStepId(id);
  }

  function next(a: Answers = answers) {
    clearTimeout(timer.current);
    if (!isAnswered(stepId, a)) return;
    const p = stepPath(a, todayOnly);
    const to = p[p.indexOf(stepId) + 1];
    if (to) go(to);
    else onDone(a);
  }

  /** Records an answer; a one-tap answer moves on after a beat, so the choice is seen first. */
  function answer(patch: Partial<Answers>) {
    const a = { ...answers, ...patch };
    setAnswers(a);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => next(a), motion.duration.slow);
  }

  function back() {
    if (index > 0) go(path[index - 1], "back");
    else onCancel();
  }

  const entering = (direction === "back" ? FadeInLeft : FadeInRight)
    .springify()
    .damping(motion.spring.settle.damping + 6)
    .stiffness(motion.spring.settle.stiffness + 60);

  const footer = (
    <>
      <Button label={stepId === "review" ? "Save plan" : "Continue"} disabled={!answered} onPress={() => next()} />
      {stepId === "focus" && <Button variant="ghost" label="Pick my own exercises" onPress={() => onDone({ ...answers, focus: null })} />}
    </>
  );

  return (
    <Screen footer={footer}>
      <Stack.Screen options={{ headerShown: false }} />
      <OnboardingHeader value={index + 1} total={path.length} onBack={back} />
      <Animated.View key={stepId} entering={entering} style={styles.body}>
        <Step id={stepId} answers={answers} answer={answer} />
      </Animated.View>
    </Screen>
  );
}

function Step({ id, answers: a, answer }: { id: StepId; answers: Answers; answer: (patch: Partial<Answers>) => void }) {
  switch (id) {
    case "access":
      return (
        <>
          <StepHeading title="What can you train with?" />
          <Options>
            {ACCESS_CHOICES.map((o) => (
              <Choice key={o.value} radio label={o.label} selected={a.access === o.value} onPress={() => answer({ access: o.value })} />
            ))}
          </Options>
        </>
      );
    case "level":
      return (
        <>
          <StepHeading title="How much have you lifted?" />
          <Options>
            {LEVEL_CHOICES.map((o) => (
              <Choice key={o.value} radio label={o.label} selected={a.level === o.value} onPress={() => answer({ level: o.value })} />
            ))}
          </Options>
        </>
      );
    case "plan":
      return (
        <>
          <StepHeading title="Want a weekly plan?" body="We pick each session and keep your place." />
          <Options>
            <Choice radio label="Yes, plan my week" selected={a.wantsPlan === true} onPress={() => answer({ wantsPlan: true })} />
            <Choice radio label="No, just today" selected={a.wantsPlan === false} onPress={() => answer({ wantsPlan: false })} />
          </Options>
        </>
      );
    case "goal":
      return (
        <>
          <StepHeading title="What's your goal?" />
          <Options>
            {GOALS.map((g) => (
              <Choice key={g.value} radio label={g.label} detail={g.detail} selected={a.goal === g.value} onPress={() => answer({ goal: g.value })} />
            ))}
          </Options>
        </>
      );
    case "days":
      return (
        <>
          <StepHeading title="How many days a week?" />
          <NumberKeys values={DAY_OPTIONS} value={a.days} onChange={(days) => answer({ days })} />
        </>
      );
    case "review": {
      if (!a.goal || a.days === undefined) return null;
      const sessions = planSessions(a.goal, a.days);
      return (
        <>
          <StepHeading title="Your plan" body={`${goalLabel(a.goal)} · ${sessions.length} days a week, in this order.`} />
          <NumberedItems items={sessions.map((f) => ({ title: f.label, body: f.summary }))} />
        </>
      );
    }
    case "focus":
      return (
        <>
          <StepHeading title="What do you want to hit today?" />
          {FOCUS_GROUPS.map((g) => (
            <View key={g.id} style={styles.group}>
              <T variant="caption" tone="textMuted" accessibilityRole="header">
                {g.title}
              </T>
              <Options>
                {FOCUSES.filter((f) => f.group === g.id).map((f) => (
                  <Choice key={f.id} radio label={f.label} detail={f.summary} selected={a.focus === f.id} onPress={() => answer({ focus: f.id })} />
                ))}
              </Options>
            </View>
          ))}
        </>
      );
  }
}

function Options({ children }: { children: ReactNode }) {
  return (
    <View style={styles.options} accessibilityRole="radiogroup">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xl },
  options: { gap: space.sm },
  group: { gap: space.sm },
});
