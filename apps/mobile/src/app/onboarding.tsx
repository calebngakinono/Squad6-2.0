import {
  firstIncompleteStepId,
  nextStepId,
  pathFor,
  validateAnswer,
  type AnswerValue,
  type Answers,
  type OnboardingFlow,
  type OnboardingStep,
} from "@squad-six/shared";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { Easing, FadeIn, FadeInLeft, FadeInRight } from "react-native-reanimated";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { TextLink } from "@/components/text-link";
import { AccountChoices } from "@/features/auth/account-choices";
import { completeOnboarding, loadFlow, loadServerProgress, onboardingErrorMessage, saveServerProgress } from "@/features/onboarding/api";
import {
  GapLayout,
  NumberedItems,
  OnboardingHeader,
  PlanLayout,
  ProItems,
  StepHeading,
  WelcomeLayout,
} from "@/features/onboarding/layouts";
import { clearProgress, readProgress, writeProgress } from "@/features/onboarding/local";
import { readPendingInvite } from "@/features/squads/pending-invite";
import { setRouteAfterOnboarding } from "@/features/onboarding/next-route";
import { useOnboardingStatus } from "@/features/onboarding/status";
import { StepInput } from "@/features/onboarding/step-input";
import { WatchSetupAction } from "@/features/onboarding/watch-setup";
import { routeAfterOnboarding } from "@/features/onboarding/view";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { motion, space } from "@/theme/tokens";
import { Field } from "@/theme/theme";

// Onboarding runs before the account exists: questions and the pitch first, the account near the end,
// then the closing free-to-compete screen. Answers stay on the phone until sign-up, then complete_onboarding() saves them.
// Someone already signed in (an account that never finished onboarding) skips the account step.
export default function OnboardingScreen() {
  const { session } = useSession();
  const signedIn = !!session;
  const userId = session?.user.id ?? null;
  const { refresh } = useOnboardingStatus();
  const [flow, setFlow] = useState<OnboardingFlow | null>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // A one-tap answer moves on by itself after a beat, so the choice is seen before the screen changes.
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Which way the last move went, so the next screen comes in from that side.
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  // The step to show after `from`, skipping the account step once signed in.
  const after = useCallback(
    (f: OnboardingFlow, from: string, a: Answers): string | null => {
      let next = nextStepId(f, from, a);
      while (next && signedIn && f.steps.find((s) => s.id === next)?.type === "signup") next = nextStepId(f, next, a);
      return next;
    },
    [signedIn],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const f = await loadFlow();
      const [local, invite] = await Promise.all([readProgress(f.version), readPendingInvite()]);
      // Nothing on this phone: carry on from the account's progress (another phone, or a reinstall).
      const saved = local ?? (userId ? await loadServerProgress(userId, f.version) : null);
      if (!active) return;
      const a = saved?.answers ?? {};
      // Arrived through an invite link: "I have an invite code" is already true (still changeable).
      if (invite && a.squad === undefined && f.steps.some((s) => s.id === "squad")) a.squad = "code";
      const path = pathFor(f, a);
      let start = saved && path.includes(saved.stepId) ? saved.stepId : path[0];
      // Just created the account on the sign-up step: carry on to the next one.
      if (signedIn && f.steps.find((s) => s.id === start)?.type === "signup") start = after(f, start, a) ?? start;
      setFlow(f);
      setAnswers(a);
      setStepId(start);
    })().catch(() => active && setLoadError(true));
    return () => {
      active = false;
    };
  }, [attempt, signedIn, after, userId]);

  if (loadError) {
    return (
      <Field>
      <Screen>
        <EmptyState
          title="Couldn't load Squad Six"
          message="Check your connection and try again."
          action={{
            label: "Try again",
            onPress: () => {
              setLoadError(false);
              setAttempt((n) => n + 1);
            },
          }}
        />
      </Screen>
      </Field>
    );
  }
  if (!flow || !stepId) {
    return (
      <Field>
        <Screen scroll={false}>
          <Loading label="Loading" fill />
        </Screen>
      </Field>
    );
  }

  const f = flow;
  const step = f.steps.find((s) => s.id === stepId)!;
  const path = pathFor(f, answers);
  const index = path.indexOf(stepId);
  const value = answers[stepId];
  const answered = validateAnswer(step, value) === null;

  function go(id: string, a: Answers = answers, way: "forward" | "back" = "forward") {
    clearTimeout(advanceTimer.current);
    setDirection(way);
    setError(null);
    setStepId(id);
    writeProgress(f.version, id, a);
    if (signedIn) saveServerProgress(f.version, id, a);
  }

  function setValue(v: AnswerValue | undefined, picked = false) {
    setError(null);
    const copy = { ...answers };
    if (v === undefined) delete copy[step.id];
    else copy[step.id] = v;
    setAnswers(copy);
    writeProgress(f.version, step.id, copy);
    if (signedIn) saveServerProgress(f.version, step.id, copy);
    clearTimeout(advanceTimer.current);
    if (!picked || validateAnswer(step, v) !== null) return;
    const to = after(f, step.id, copy);
    if (to) advanceTimer.current = setTimeout(() => go(to, copy), motion.duration.slow);
  }

  function back() {
    let i = index - 1;
    while (i > 0 && signedIn && f.steps.find((s) => s.id === path[i])?.type === "signup") i--;
    if (i >= 0) go(path[i], answers, "back");
  }

  async function finish() {
    const missing = firstIncompleteStepId(f, answers);
    if (missing) {
      go(missing);
      setError("Please answer this one to finish.");
      return;
    }
    if (!signedIn) {
      const signup = path.find((id) => f.steps.find((s) => s.id === id)?.type === "signup");
      if (signup) go(signup);
      return;
    }
    setBusy(true);
    try {
      await completeOnboarding(f, answers);
      await clearProgress();
      setRouteAfterOnboarding(routeAfterOnboarding(answers));
      haptic.success();
      await refresh(); // The navigator switches to the app.
    } catch (e) {
      haptic.error();
      setError(onboardingErrorMessage(e));
      setBusy(false);
    }
  }

  function next() {
    const problem = validateAnswer(step, value);
    if (problem) {
      setError(problem);
      return;
    }
    const to = after(f, step.id, answers);
    if (to) go(to);
    else finish();
  }

  const isWelcome = step.type === "info" && step.layout === "welcome";
  const showHeader = index > 0 && step.type !== "paywall";

  // All of onboarding is on the floodlit field: the first thing anyone sees of Squad Six is the track.
  return (
    <Field>
    <Screen footer={<Footer step={step} answered={answered} busy={busy} signedIn={signedIn} onNext={next} />}>
      {showHeader && <OnboardingHeader value={index + 1} total={path.length} onBack={back} />}
      {/* Each screen glides in from the side you are moving towards; the closing free-to-compete screen simply fades in.
          No springs, so nothing bounces or wobbles. Reanimated follows the system Reduce Motion setting. */}
      <Animated.View key={step.id} entering={enteringFor(step, direction)} style={[styles.body, isWelcome && styles.grow]}>
        <StepBody step={step} answers={answers} value={value} onChange={setValue} onSubmit={next} />
        {error && <Notice message={error} />}
      </Animated.View>
    </Screen>
    </Field>
  );
}

// Calm, eased movement only (Caleb, 2026-12-14: the springy slide-ins and the Pro sheet's bounce read as shaking).
function enteringFor(step: OnboardingStep, way: "forward" | "back") {
  if (step.type === "info" && step.layout === "welcome") return FadeIn.duration(motion.duration.slow);
  if (step.type === "paywall") return FadeIn.duration(motion.duration.base);
  const from = way === "back" ? FadeInLeft : FadeInRight;
  return from.duration(motion.duration.base).easing(Easing.out(Easing.cubic));
}

type BodyProps = {
  step: OnboardingStep;
  answers: Answers;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue | undefined, picked?: boolean) => void;
  onSubmit: () => void;
};

function StepBody({ step, answers, value, onChange, onSubmit }: BodyProps) {
  switch (step.type) {
    case "info":
      switch (step.layout) {
        case "welcome":
          return <WelcomeLayout step={step} />;
        case "gap":
          return <GapLayout step={step} answers={answers} />;
        case "plan":
          return <PlanLayout step={step} answers={answers} />;
        case "how_it_works":
          return (
            <>
              <StepHeading title={step.title} body={step.body} />
              <NumberedItems items={step.items} />
              {/* Apple Watch wearers (flow v5): the button that opens Apple's Health permission sheet. */}
              {(step.id === "watch_setup" || step.id === "other_tracker") && <WatchSetupAction />}
            </>
          );
        default:
          return <StepHeading title={step.title} body={step.body} large />;
      }
    case "signup":
      return <StepHeading title={step.title} body={step.body} />;
    case "paywall":
      return (
        <>
          <StepHeading title={step.title} body={step.body} />
          <ProItems items={step.items} />
        </>
      );
    default:
      return (
        <>
          <StepHeading title={step.title} body={step.body} />
          <StepInput key={step.id} step={step} value={value} onChange={onChange} onSubmit={onSubmit} />
        </>
      );
  }
}

type FooterProps = { step: OnboardingStep; answered: boolean; busy: boolean; signedIn: boolean; onNext: () => void };

function Footer({ step, answered, busy, signedIn, onNext }: FooterProps) {
  if (step.type === "signup") {
    return (
      <>
        <AccountChoices mode="sign-up" />
        <TextLink align="center" lead="Already have an account?" label="Sign in" onPress={() => router.push("/sign-in")} />
      </>
    );
  }
  const isWelcome = step.type === "info" && step.layout === "welcome";
  return (
    <>
      <Button label={step.cta ?? "Continue"} onPress={onNext} busy={busy} disabled={!answered} />
      {isWelcome && !signedIn && <Button variant="ghost" label="I already have an account" onPress={() => router.push("/sign-in")} />}
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xl },
  grow: { flexGrow: 1 },
});
