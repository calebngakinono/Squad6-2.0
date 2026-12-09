import { useEffect, useState } from "react";
import { Alert, Linking, Platform, StyleSheet, View } from "react-native";
import { Notice } from "@/components/notice";
import { Button } from "@/components/button";
import { Progress } from "@/components/progress";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { Block } from "@/features/workout/lanes";
import { nextGuideStep, syncGuide, type LocalWorkout } from "@/features/workout/store";
import { space } from "@/theme/tokens";
import { addStepFlow, applyGuide, stepMenu } from "./actions";
import { cuesAllowed } from "./cues";
import { formatClock, formatMeters, formatTarget } from "./format";
import { position, updateStep } from "./model";
import { savePlan } from "./store";
import { StepList } from "./step-list";
import { cueFor } from "./yoga";

type Props = {
  workout: LocalWorkout;
  open: boolean;
  /** Active seconds right now (the workout timer). */
  seconds: number;
  /** Distance this phone's GPS has measured; null when it isn't measuring (indoors, a pool, GPS off). */
  distM: number | null;
  miles: boolean;
};

// The guided plan during the workout: the step you're on, what's left of it, what's next, and Next.
// Steps move on from the workout timer and GPS distance, with a buzz at each change while the app is
// open. After the finish: how much of the plan was followed. Only a guide: it is never evidence.
export function GuideLive({ workout, open, seconds, distM, miles }: Props) {
  const guide = workout.guide!;
  const { plan, marks } = guide;
  const pos = position(plan.steps, marks, seconds, distM);

  useEffect(() => {
    if (open && syncGuide(seconds, distM)) haptic.success();
  }, [open, seconds, distM]);

  // Whether step changes can reach the lock screen (checked once while recording).
  const [cues, setCues] = useState<boolean | null>(null);
  useEffect(() => {
    if (open) void cuesAllowed().then(setCues);
  }, [open]);

  const step = plan.steps[pos.index];
  const next = plan.steps[pos.index + 1];
  const cue = step ? cueFor(step.label) : null;
  const timedSession = workout.activity === "hiit" || workout.activity === "yoga";

  if (!open) {
    const reached = Math.min(plan.steps.length, marks[marks.length - 1].index);
    return (
      <View style={styles.wrap}>
        <Block gap={space.md}>
          <T variant="heading">{plan.title}</T>
          <T tone="textMuted">{reached >= plan.steps.length ? `You followed all ${plan.steps.length} steps.` : `You followed ${reached} of ${plan.steps.length} steps.`}</T>
          <Button
            label="Save this plan"
            variant="ghost"
            onPress={() => {
              const store = (name: string) => {
                savePlan(name, plan);
                Alert.alert("Plan saved", "Find it next time under Your plans.");
              };
              if (Platform.OS === "ios") Alert.prompt("Save this plan", undefined, (name) => name?.trim() && store(name), "plain-text", plan.title);
              else store(plan.title);
            }}
          />
        </Block>
        <StepList steps={plan.steps} miles={miles} mode="review" current={reached} />
      </View>
    );
  }

  const left =
    pos.left.kind === "time"
      ? `${formatClock(pos.left.seconds)} left`
      : pos.left.kind === "distance"
        ? `${formatMeters(Math.round(pos.left.meters / 10) * 10, miles)} to go`
        : pos.left.kind === "tap"
          ? `${step ? formatTarget(step.target, miles) : ""}: tap Next when done`
          : "Tap Next when you're ready";

  return (
    <View style={styles.wrap}>
      <Block gap={space.md}>
        {pos.complete ? (
          <>
            <T variant="title">Plan complete</T>
            <T tone="textMuted">Keep going as long as you like, or finish.</T>
          </>
        ) : (
          <>
            <T variant="title" accessibilityLiveRegion="polite">
              {step.label}
            </T>
            {cue ? <T variant="small" tone="textMuted">{cue}</T> : null}
            {/* Circuits and flows follow the step clock, so its countdown is the number to glance at. */}
            <T variant={timedSession && pos.left.kind === "time" ? "display" : "metric"} numeric tone={step.kind === "rest" ? "text" : "accent"}>
              {left}
            </T>
            {(pos.left.kind === "time" || pos.left.kind === "distance") && <Progress value={Math.round(pos.fraction * 1000)} total={1000} label={`${step.label} progress`} />}
            <T tone="textMuted">
              {`Step ${pos.index + 1} of ${plan.steps.length}${next ? ` · Next: ${next.label}, ${formatTarget(next.target, miles)}` : " · Last step"}`}
            </T>
            <Button label={next ? "Next step" : "Finish the plan"} variant="secondary" onPress={() => nextGuideStep(seconds, distM)} />
          </>
        )}
      </Block>
      {cues === false && !pos.complete && (
        <Notice
          message="Turn on notifications to feel each step with your phone locked."
          action={{ label: "Open Settings", onPress: () => void Linking.openSettings() }}
        />
      )}
      <StepList
        steps={plan.steps}
        miles={miles}
        mode="live"
        current={pos.index}
        onTarget={(id, target) => applyGuide("live", (p) => updateStep(p, id, { target }))}
        onMenu={(s) => void stepMenu("live", plan, s, pos.index + 1)}
      />
      <Button label="Add step" variant="ghost" onPress={() => void addStepFlow("live", plan)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
});
