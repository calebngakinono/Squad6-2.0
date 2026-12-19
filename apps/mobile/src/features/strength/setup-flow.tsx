import { Stack } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeInLeft, FadeInRight, FadeOutLeft, FadeOutRight } from "react-native-reanimated";
import { Button } from "@/components/button";
import { Choice } from "@/components/choice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { NumberedItems, OnboardingHeader, StepHeading } from "@/features/onboarding/layouts";
import { motion, space } from "@/theme/tokens";
import {
  ACCESS_CHOICES,
  ADVANCE_DELAY_MS,
  AUTO_ADVANCE,
  GOALS,
  goalLabel,
  isAnswered,
  LEVEL_CHOICES,
  LIMITATION_CHOICES,
  MAX_DAYS,
  MAX_PRIORITIES,
  METHOD_CHOICES,
  MIN_DAYS,
  MINUTE_OPTIONS,
  PRIORITY_CHOICES,
  progressTotal,
  setupFrom,
  stepPath,
  type Answers,
  type StepId,
} from "./setup";
import { BODYWEIGHT_EQUIPMENT, EQUIPMENT_LABEL, kitFor } from "./library";
import { buildProgram, splitOptions } from "./program";
import { suggestedWeekdays, WEEKDAY_LABEL } from "./schedule";
import { FOCUS_GROUPS, FOCUSES } from "./templates";

type Props = {
  initial: Answers;
  /** Ask only what to train today (from the ready screen); the saved setup stays as it is. */
  todayOnly?: boolean;
  /** Back from the first question. */
  onCancel: () => void;
  onDone: (answers: Answers) => void;
  /** Days a week from the account's onboarding, to pre-select the days the first time. */
  suggestedDays?: number | null;
};

// The training program setup ("start your journey"): Gym or Bodyweight first, then the equipment, then the
// rest. Asked once; afterwards the program opens straight on today's session. The questions, one per
// screen in the onboarding's style: a back button and progress bar at
// the top, big answer rows, Continue pinned at the bottom. Short either/or answers move on by themselves
// once the check has landed (AUTO_ADVANCE); choices worth comparing wait for Continue. Going back keeps
// every answer. The question leaving slides out towards where it came from while the next slides in.
export function SetupFlow({ initial, todayOnly = false, onCancel, onDone, suggestedDays }: Props) {
  const [given, setAnswers] = useState<Answers>(initial);
  // Until the days are answered, their weekly commitment from onboarding, spread over the week.
  const answers: Answers =
    given.weekdays === undefined && suggestedDays ? { ...given, weekdays: suggestedWeekdays(Math.min(MAX_DAYS, Math.max(MIN_DAYS, suggestedDays))) } : given;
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
      <Button label={stepId === "review" ? "Start my program" : "Continue"} disabled={!answered} onPress={() => next()} />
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
          <StepHeading title={a.method === "bodyweight" ? "How long have you been training?" : "How experienced are you?"} body="This sets how many exercises and sets each session has." />
          <Options>
            {LEVEL_CHOICES.map((o) => (
              <Choice key={o.value} radio label={o.label} detail={o.detail} selected={a.level === o.value} onPress={() => answer({ level: o.value })} />
            ))}
          </Options>
        </>
      );
    case "goal":
      return (
        <>
          <StepHeading title="What's your main goal?" />
          <Options>
            {GOALS.map((g) => (
              <Choice key={g.value} radio label={g.label} detail={g.detail} selected={a.goal === g.value} onPress={() => answer({ goal: g.value })} />
            ))}
          </Options>
        </>
      );
    case "days": {
      const days = a.weekdays ?? [];
      const toggle = (d: number) => answer({ weekdays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((x, y) => x - y) });
      return (
        <>
          <StepHeading
            title="Which days can you train?"
            body={days.length < MIN_DAYS ? `Pick ${MIN_DAYS} to ${MAX_DAYS} days.` : days.length > MAX_DAYS ? `At most ${MAX_DAYS}: everyone needs a rest day.` : `${days.length} days a week.`}
          />
          <View style={styles.options}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <Choice key={d} label={WEEKDAY_LABEL[d]} selected={days.includes(d)} onPress={() => toggle(d)} />
            ))}
          </View>
        </>
      );
    }
    case "minutes":
      return (
        <>
          <StepHeading title="How long can a session be?" body="Including a 5-minute warm-up. Longer sessions get more exercises." />
          <Options>
            {MINUTE_OPTIONS.map((m) => (
              <Choice key={m} radio label={`${m} minutes`} selected={a.minutes === m} onPress={() => answer({ minutes: m })} />
            ))}
          </Options>
        </>
      );
    case "split": {
      const options = splitOptions(a.weekdays?.length ?? MIN_DAYS);
      return (
        <>
          <StepHeading title="How should the week be split?" body="Every option trains each muscle at least twice a week." />
          <Options>
            {options.map((o) => (
              <Choice
                key={o.split}
                radio
                label={o.recommended ? `${o.label} (recommended)` : o.label}
                detail={o.sessions.map((x) => x.label).join(" · ")}
                selected={(a.split === "auto" ? options[0].split : a.split) === o.split}
                onPress={() => answer({ split: o.recommended ? "auto" : o.split })}
              />
            ))}
          </Options>
        </>
      );
    }
    case "priorities": {
      const have = a.priorities ?? [];
      return (
        <>
          <StepHeading title="Anything to prioritise?" body={`Up to ${MAX_PRIORITIES}. They get an extra exercise and an extra set on the days that train them.`} />
          <View style={styles.options}>
            <Choice label="No preference" selected={a.priorities !== undefined && have.length === 0} onPress={() => answer({ priorities: [] })} />
            {PRIORITY_CHOICES.map((o) => (
              <Choice
                key={o.value}
                label={o.label}
                selected={have.includes(o.value)}
                disabled={!have.includes(o.value) && have.length >= MAX_PRIORITIES}
                onPress={() => answer({ priorities: have.includes(o.value) ? have.filter((x) => x !== o.value) : [...have, o.value] })}
              />
            ))}
          </View>
        </>
      );
    }
    case "limitations": {
      const have = a.limitations ?? [];
      return (
        <>
          <StepHeading title="Anything to go easy on?" body="We'll leave out exercises that load it heavily. This isn't medical advice: for pain, see a physio or doctor." />
          <View style={styles.options}>
            <Choice label="Nothing" selected={a.limitations !== undefined && have.length === 0} onPress={() => answer({ limitations: [] })} />
            {LIMITATION_CHOICES.map((o) => (
              <Choice
                key={o.value}
                label={o.label}
                selected={have.includes(o.value)}
                onPress={() => answer({ limitations: have.includes(o.value) ? have.filter((x) => x !== o.value) : [...have, o.value] })}
              />
            ))}
          </View>
        </>
      );
    }
    case "review": {
      const setup = setupFrom(a);
      if (!setup || !a.method || !a.level) return null;
      const kit = kitFor({ method: a.method, access: a.access ?? "gym", equipment: a.equipment ?? [] });
      const program = buildProgram(
        { method: a.method, kit, level: a.level, goal: setup.goal, days: setup.days, minutes: setup.minutes, split: setup.split, priorities: setup.priorities, limitations: setup.limitations },
        { level: a.level, unit: "kg", history: new Map(), newId: reviewId },
      );
      const days = setup.weekdays ?? [];
      return (
        <>
          <StepHeading title="Your program" body={`${goalLabel(setup.goal)} · ${program.splitLabel} · ${setup.minutes} min`} />
          <NumberedItems
            items={program.sessions.map((x, k) => ({
              title: `${days[k] !== undefined ? `${WEEKDAY_LABEL[days[k]]}: ` : ""}${x.label}`,
              body: `${x.summary} · ${x.plan.items.length} exercises`,
            }))}
          />
          {program.notes.map((n) => (
            <T key={n} variant="small" tone="textMuted">
              {n}
            </T>
          ))}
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

let reviewCount = 0;
const reviewId = () => `review-${reviewCount++}`;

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
