import { Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, BackHandler } from "react-native";
import { Button } from "@/components/button";
import { OnboardingHeader } from "@/features/onboarding/layouts";
import { Stage } from "@/features/onboarding/stage";
import { suggestedWeekdays } from "./schedule";
import { ADVANCE_DELAY_MS, buttonFor, isAnswered, MAX_DAYS, MIN_DAYS, ONE_TAP, sameAnswers, settled, stepAfter, stepPath, type Answers, type StepId } from "./setup";
import { SetupStep, STANDS_WITH_ATHLETE } from "./setup-steps";

type Props = {
  userId: string;
  initial: Answers;
  /** There is a program already: open on everything answered so far, to change one answer at a time. */
  saved?: boolean;
  /** Ask only what to train today (from the program); the saved setup stays as it is. */
  todayOnly?: boolean;
  /** Leaving without an answer. */
  onCancel: () => void;
  onDone: (answers: Answers) => void;
  /** Days a week from the account's onboarding, to pre-select the days the first time. */
  suggestedDays?: number | null;
};

// "Start your journey": the questions a training program is built from, on the same stage as the account's onboarding.
// What they train with comes first, then experience, goal, the week, what to focus on and what to go easy on; the
// review shows the program those answers make, and any of them can be changed from there. Asked once; afterwards the
// training program opens straight on the next session, and "Change setup" opens the review.
export function SetupFlow({ userId, initial, saved = false, todayOnly = false, onCancel, onDone, suggestedDays }: Props) {
  const [given, setAnswers] = useState<Answers>(initial);
  // Until the days are answered, their weekly commitment from onboarding, spread over the week.
  const answers: Answers =
    given.weekdays === undefined && suggestedDays ? { ...given, weekdays: suggestedWeekdays(Math.min(MAX_DAYS, Math.max(MIN_DAYS, suggestedDays))) } : given;
  const [at, setAt] = useState<{ id: StepId; answered: boolean }>(() => {
    const id = saved ? "review" : stepPath(initial, todayOnly)[0];
    return { id, answered: isAnswered(id, initial) };
  });
  // The answers as they were when one was opened from the review, to go back to.
  const [kept, setKept] = useState<Answers | null>(null);
  const changing = kept !== null;
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const path = stepPath(answers, todayOnly);
  const index = path.indexOf(at.id);

  function go(id: StepId, a: Answers = answers, way: "forward" | "back" = "forward") {
    clearTimeout(timer.current);
    setDirection(way);
    setAt({ id, answered: isAnswered(id, a) });
  }

  function next(from: Answers = answers) {
    clearTimeout(timer.current);
    const a = settled(at.id, from);
    if (!isAnswered(at.id, a)) return;
    setAnswers(a);
    const to = stepAfter(at.id, a, { changing, todayOnly });
    if (!to) return onDone(a);
    // Back where the change started: the review again.
    if (changing && to === "review") setKept(null);
    go(to, a, changing && to === "review" ? "back" : "forward");
  }

  /** Records an answer. On a one-tap question, moves on after a beat so the choice is seen first. */
  function answer(patch: Partial<Answers>) {
    const a = { ...answers, ...patch };
    setAnswers(a);
    clearTimeout(timer.current);
    if (ONE_TAP.has(at.id)) timer.current = setTimeout(() => next(a), ADVANCE_DELAY_MS);
  }

  function change(id: StepId) {
    setKept(answers);
    go(id);
  }

  function back() {
    if (kept) {
      setAnswers(kept);
      setKept(null);
      go("review", kept, "back");
    } else if (!saved && index > 0) {
      go(path[index - 1], answers, "back");
    } else if (saved && !sameAnswers(answers, initial)) {
      Alert.alert("Leave without saving?", "Your program stays as it was.", [
        { text: "Keep editing", style: "cancel" },
        { text: "Leave", style: "destructive", onPress: onCancel },
      ]);
    } else {
      onCancel();
    }
  }

  // Android's own back button goes back a question, like the one on screen.
  const goBack = useRef(back);
  useEffect(() => {
    goBack.current = back;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const label = buttonFor(at.id, answers, { answeredBefore: at.answered, saved });
  const footer = label ? (
    <>
      <Button label={label} disabled={!isAnswered(at.id, settled(at.id, answers))} onPress={() => next()} />
      {at.id === "focus" ? <Button variant="ghost" label="Pick my own exercises" onPress={() => onDone({ ...answers, focus: null })} /> : null}
    </>
  ) : undefined;
  // Walking through the questions the landscape moves along; a single change doesn't send it back.
  const walked = saved || changing || todayOnly ? 1 : index / (path.length - 1);

  return (
    <>
      {/* A swipe would leave the whole setup, not go back a question. */}
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !saved && !changing && !todayOnly && index === 0 }} />
      <Stage
        page={at.id}
        scene={!saved && !changing && STANDS_WITH_ATHLETE.has(at.id) ? "athlete" : undefined}
        walked={walked}
        from={direction}
        // The finished program stands under the sun; what it was made from is further down.
        sky={at.id === "review" && !saved ? 0.16 : 0}
        top={<OnboardingHeader progress={saved || changing || todayOnly ? undefined : { value: index + 1, total: path.length }} onBack={back} />}
        footer={footer}
      >
        <SetupStep id={at.id} userId={userId} answers={answers} first={!saved && !changing} from={direction} answer={answer} onChange={change} />
      </Stage>
    </>
  );
}
