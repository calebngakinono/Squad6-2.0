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
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeInLeft, FadeInRight } from "react-native-reanimated";
import { Brand } from "@/components/brand";
import { Button } from "@/components/button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { TextLink } from "@/components/text-link";
import { AccountChoices } from "@/features/auth/account-choices";
import { completeOnboarding, loadFlow, loadServerProgress, onboardingErrorMessage, saveServerProgress } from "@/features/onboarding/api";
import { Landscape } from "@/features/onboarding/landscape";
import { GapLayout, OnboardingHeader, OneAtATime, PlanLayout, Points, Statement, StepHeading, WelcomeLayout } from "@/features/onboarding/layouts";
import { clearProgress, readProgress, writeProgress } from "@/features/onboarding/local";
import { setRouteAfterOnboarding } from "@/features/onboarding/next-route";
import { useOnboardingStatus } from "@/features/onboarding/status";
import { StepInput } from "@/features/onboarding/step-input";
import { hasButton, routeAfterOnboarding, walkedTo } from "@/features/onboarding/view";
import { useWatchSetup, WatchConnected } from "@/features/onboarding/watch-setup";
import { readPendingInvite } from "@/features/squads/pending-invite";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { Field } from "@/theme/theme";
import { layout, motion, space } from "@/theme/tokens";

// Onboarding runs before the account exists: questions and the pitch first, the account near the end,
// then the closing free-to-compete screen. Answers stay on the phone until sign-up, then complete_onboarding() saves them.
// Someone already signed in (an account that never finished onboarding) skips the account step.
export default function OnboardingScreen() {
  const { session } = useSession();
  const signedIn = !!session;
  const userId = session?.user.id ?? null;
  const { refresh } = useOnboardingStatus();
  const [flow, setFlow] = useState<OnboardingFlow | null>(null);
  // The step on screen, and whether it had an answer when it opened (view.ts, hasButton).
  const [at, setAt] = useState<{ id: string; answered: boolean } | null>(null);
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
      setAt({ id: start, answered: isAnswered(f, start, a) });
    })().catch(() => active && setLoadError(true));
    return () => {
      active = false;
    };
  }, [attempt, signedIn, after, userId]);

  if (loadError) {
    return (
      <Stage
        page="error"
        walked={1}
        top={<Brand />}
        footer={
          <Button
            label="Try again"
            onPress={() => {
              setLoadError(false);
              setAttempt((n) => n + 1);
            }}
          />
        }
      >
        <Statement title={"Couldn't load Squad\u00A0Six"} body="Check your connection and try again." />
      </Stage>
    );
  }
  if (!flow || !at) {
    return (
      <Stage page={null} walked={1} top={<Brand />}>
        {/* Most of the time the first words are here before anyone needs to be told. */}
        <Animated.View entering={FadeIn.delay(1000)}>
          <Loading label="Loading" />
        </Animated.View>
      </Stage>
    );
  }

  const f = flow;
  const step = f.steps.find((s) => s.id === at.id)!;
  const path = pathFor(f, answers);
  const index = path.indexOf(step.id);
  const value = answers[step.id];
  const answered = validateAnswer(step, value) === null;

  function go(id: string, a: Answers = answers, way: "forward" | "back" = "forward") {
    clearTimeout(advanceTimer.current);
    setDirection(way);
    setError(null);
    setAt({ id, answered: isAnswered(f, id, a) });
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
    if (!to) return;
    // The city list closes with the choice, so there is nothing to see in the beat.
    if (step.type === "city") go(to, copy);
    else advanceTimer.current = setTimeout(() => go(to, copy), motion.duration.slow);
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

  const door = (step.type === "info" && step.layout === "welcome") || step.type === "paywall";
  const button = hasButton(step, { answered: at.answered, last: after(f, step.id, answers) === null });

  return (
    <Stage
      page={step.id}
      walked={walkedTo(f, path, step.id)}
      from={direction}
      // Results appear under the city field, so it stays put at the top. Not tied to the keyboard: that opens a moment
      // after the step, and the picture would first go down and then up.
      high={step.type === "city" && value === undefined}
      top={door ? <Brand /> : <OnboardingHeader value={index + 1} total={path.length} onBack={index > 0 ? back : undefined} />}
      footer={button ? <Footer step={step} answered={answered} busy={busy} signedIn={signedIn} onNext={next} onProblem={setError} /> : undefined}
    >
      <StepBody step={step} answers={answers} value={value} onChange={setValue} onSubmit={next} />
      {error && <Notice message={error} />}
    </Stage>
  );
}

const isAnswered = (f: OnboardingFlow, id: string, a: Answers) => {
  const step = f.steps.find((s) => s.id === id);
  return !!step && validateAnswer(step, a[id]) === null;
};

type StageProps = {
  /** Which step this is: a new one comes in from the side you are moving towards. Null while the steps are loading. */
  page: string | null;
  /** How far along the landscape it stands (view.ts, walkedTo). */
  walked: number;
  from?: "forward" | "back";
  /** Keeps the words under the header instead of at the foot of the screen. */
  high?: boolean;
  top: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

// The frame every step shares, on the navy field in light appearance too. The words stand at the foot of the screen,
// within reach of a thumb, and the landscape has the height they leave.
function Stage({ page, walked, from = "forward", high = false, top, footer, children }: StageProps) {
  const [horizon, setHorizon] = useState<number | null>(null);
  return (
    <Field>
      <Screen page={page ?? undefined} footer={footer} contentStyle={styles.content}>
        <Landscape at={walked} horizon={horizon} />
        {top}
        <View style={[styles.room, !high && styles.grow]} />
        {/* Calm, eased movement only (Caleb, 2026-12-14). Reanimated follows the system's Reduce Motion setting.
            The words wait a moment, so the ground is there before them. */}
        <Animated.View
          key={page ?? "loading"}
          entering={(from === "back" ? FadeInLeft : FadeInRight).delay(motion.duration.instant).duration(motion.duration.slow).easing(Easing.out(Easing.cubic))}
          onLayout={page === null ? undefined : (e) => setHorizon(e.nativeEvent.layout.y)}
          style={styles.words}
        >
          {children}
        </Animated.View>
      </Screen>
    </Field>
  );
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
              {step.items.length > 3 ? <OneAtATime items={step.items} /> : <Points items={step.items} />}
              {READS_HEALTH.has(step.id) && <WatchConnected />}
            </>
          );
        default:
          return (
            <>
              <Statement title={step.title} body={step.body} />
              {READS_HEALTH.has(step.id) && <WatchConnected />}
            </>
          );
      }
    case "signup":
      return <Statement title={step.title} body={step.body} />;
    case "paywall":
      return (
        <>
          <Statement title={step.title} body={step.body} />
          <Points items={step.items} />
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

/** The steps for people who wear something: their main button opens Apple's Health permissions. */
const READS_HEALTH = new Set(["watch_setup", "other_tracker"]);

type FooterProps = {
  step: OnboardingStep;
  answered: boolean;
  busy: boolean;
  signedIn: boolean;
  onNext: () => void;
  onProblem: (message: string | null) => void;
};

function Footer({ step, answered, busy, signedIn, onNext, onProblem }: FooterProps) {
  const signIn = <TextLink align="center" lead="Already have an account?" label="Sign in" onPress={() => router.push("/sign-in")} />;
  if (step.type === "signup") {
    return (
      <>
        <AccountChoices mode="sign-up" />
        {signIn}
      </>
    );
  }
  const onward = <Button label={step.cta ?? "Continue"} onPress={onNext} busy={busy} disabled={!answered} />;
  if (READS_HEALTH.has(step.id)) return <HealthFooter onward={onward} onSkip={onNext} onProblem={onProblem} />;
  return (
    <>
      {onward}
      {step.type === "info" && step.layout === "welcome" && !signedIn && signIn}
    </>
  );
}

/** Asking for Apple Health is the main thing to do here, until it has been done or can't be. */
function HealthFooter({ onward, onSkip, onProblem }: { onward: ReactNode; onSkip: () => void; onProblem: (message: string | null) => void }) {
  const { canAsk, busy, ask } = useWatchSetup();
  if (!canAsk) return onward;
  async function allow() {
    onProblem(null);
    if (!(await ask())) onProblem("Apple Health didn't open. Try again.");
  }
  return (
    <>
      <Button label="Allow Apple Health" busy={busy} accessibilityHint="Opens Apple's screen to choose what Squad Six can read" onPress={() => void allow()} />
      <TextLink align="center" label="Not now" disabled={busy} onPress={onSkip} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: 0 },
  room: { minHeight: space.lg },
  grow: { flexGrow: 1 },
  words: { gap: layout.sectionGap },
});
