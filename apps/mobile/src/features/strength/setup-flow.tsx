import { Stack } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight } from "react-native-reanimated";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { NumberedItems, OnboardingHeader, StepHeading } from "@/features/onboarding/layouts";
import { NumberKeys } from "@/features/onboarding/step-input";
import { motion, space } from "@/theme/tokens";
import {
  ACCESS_CHOICES,
  ADVANCE_DELAY_MS,
  AUTO_ADVANCE,
  DAY_OPTIONS,
  GOALS,
  goalLabel,
  isAnswered,
  LEVEL_CHOICES,
  METHOD_CHOICES,
  planSessions,
  progressTotal,
  stepPath,
  type Answers,
  type StepId,
} from "./setup";
import { BODYWEIGHT_EQUIPMENT, EQUIPMENT_LABEL } from "./library";
import { FOCUS_GROUPS, FOCUSES } from "./templates";

type Props = {
  initial: Answers;
  /** Ask only what to train today (from the ready screen); the saved setup stays as it is. */
  todayOnly?: boolean;
  /** Back from the first question. */
  onCancel: () => void;
  onDone: (answers: Answers) => void;
};

// The training program setup ("start your journey"): Gym or Bodyweight first, then the equipment, then the
// rest. Asked once; afterwards the program opens straight on today's session. The questions, one per screen in the onboarding's style: a back button and progress bar at
// the top, big answer rows, Continue pinned at the bottom. Short either/or answers move on by themselves
// once the check has landed (AUTO_ADVANCE); choices worth comparing wait for Continue. Going back keeps
// every answer. The question leaving slides out towards where it came from while the next slides in.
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

  /** Records an answer. On a one-tap question, moves on after a beat so the choice is seen first. */
  function answer(patch: Partial<Answers>) {
    const a = { ...answers, ...patch };
    setAnswers(a);
    clearTimeout(timer.current);
    if (AUTO_ADVANCE.has(stepId)) timer.current = setTimeout(() => next(a), ADVANCE_DELAY_MS);
  }

  function back() {
    if (index > 0) go(path[index - 1], "back");
    else onCancel();
  }

  // The leaving question fades out quickly (eased, no spring) and the next one lands on a soft spring a
  // moment later, so the two never fight for the eye.
  const entering = (direction === "back" ? FadeInLeft : FadeInRight)
    .delay(motion.duration.instant)
    .springify()
    .damping(motion.spring.settle.damping + 8)
    .stiffness(motion.spring.settle.stiffness + 40);
  const exiting = (direction === "back" ? FadeOutRight : FadeOutLeft).duration(motion.duration.fast).easing(Easing.out(Easing.quad));

  const footer = (
    <>
      <Button label={stepId === "review" ? "Save plan" : "Continue"} disabled={!answered} onPress={() => next()} />
      {stepId === "focus" && <Button variant="ghost" label="Pick my own exercises" onPress={() => onDone({ ...answers, focus: null })} />}
    </>
  );

  return (
    <Screen footer={footer}>
      <Stack.Screen options={{ headerShown: false }} />
      <OnboardingHeader value={index + 1} total={progressTotal(answers, todayOnly)} onBack={back} />
      <Animated.View key={stepId} entering={entering} exiting={exiting} style={styles.body}>
        <Step id={stepId} answers={answers} answer={answer} />
      </Animated.View>
    </Screen>
  );
}

function Step({ id, answers: a, answer }: { id: StepId; answers: Answers; answer: (patch: Partial<Answers>) => void }) {
  switch (id) {
    case "method":
      return (
        <>
          <StepHeading title="What do you train with?" body="You can change this later. Your history stays." />
          <Options>
            {METHOD_CHOICES.map((o) => (
              <Choice key={o.value} radio label={o.label} detail={o.detail} selected={a.method === o.value} onPress={() => answer({ method: o.value })} />
            ))}
          </Options>
        </>
      );
    case "equipment": {
      const have = a.equipment ?? [];
      return (
        <>
          <StepHeading title="What equipment do you have?" body="Tick everything you can use. We only suggest exercises you can do." />
          <View style={styles.options}>
            <Choice label="No equipment" selected={a.equipment !== undefined && have.length === 0} onPress={() => answer({ equipment: [] })} />
            {BODYWEIGHT_EQUIPMENT.map((q) => (
              <Choice
                key={q}
                label={EQUIPMENT_LABEL[q]}
                selected={have.includes(q)}
                onPress={() => answer({ equipment: have.includes(q) ? have.filter((x) => x !== q) : [...have, q] })}
              />
            ))}
          </View>
        </>
      );
    }
    case "access":
      return (
        <>
          <StepHeading title="What's in your gym?" />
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
          <StepHeading title={a.method === "bodyweight" ? "How long have you been training?" : "How much have you lifted?"} />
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
              <T variant="heading" accessibilityRole="header">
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
