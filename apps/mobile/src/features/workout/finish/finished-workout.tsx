import { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { Fact } from "@/components/facts";
import { T } from "@/components/screen-text";
import { timeFact } from "@/features/history/log";
import { saveAsRoutine } from "@/features/strength/actions";
import { finishedName } from "@/features/strength/history";
import { doneCount, donePart } from "@/features/strength/plan";
import { bestsFrom, sessionRecords } from "@/features/strength/records";
import { useStrength } from "@/features/strength/store";
import { historyKey } from "@/features/strength/templates";
import { WhatYouDid } from "@/features/strength/what-you-did";
import { useSession } from "@/lib/session";
import { space } from "@/theme/tokens";
import { activityInfo } from "../machine";
import { Measured } from "../measured";
import { clearFinishedWorkout, currentPlan, liveSeconds, type LocalWorkout } from "../store";
import type { useWorkout } from "../use-workout";
import { AfterWorkout } from "./after-workout";
import { HealthRecord } from "./health";

/** Finished this recently, the page is the end of the workout and not a look back at it. */
const JUST_NOW = 8000;

type Props = {
  workout: LocalWorkout;
  showing: ReturnType<typeof useWorkout>;
  /** Leaves the screen after doing this. */
  onLeave: (first: () => void) => void;
};

// The end of a workout that was done with this phone, almost always one in the gym: its mountains are the picture, and its
// exercises are on the page.
export function FinishedWorkout({ workout, showing, onLeave }: Props) {
  const { session } = useSession();
  const { server, pending, offline, notice, metrics, health, score } = showing;
  const strength = useStrength(session!.user.id);
  const { unit } = strength;
  const startedAt = workout.events[0].at;
  const endedAt = workout.events.at(-1)!.at;
  const [fresh] = useState(() => Date.now() - endedAt < JUST_NOW);
  const kept = pending === 0 && server && !["active", "paused"].includes(server.state) ? server : null;

  const done = donePart(currentPlan(workout));
  const plan = { ...done, title: finishedName(done) };
  const { label, sets: lifted } = activityInfo(workout.activity);
  const seconds = kept?.active_seconds ?? liveSeconds(workout, endedAt);
  // Compared with every workout before this one, which may be in what the server sent already.
  const bests = bestsFrom(strength.workouts, server?.id ?? null);
  const exercises = plan.items.map((i) => ({ name: i.name, sets: i.sets, record: strength.complete ? [...sessionRecords(i, bests.get(historyKey(i.name))).values()][0] : undefined }));
  const count = { exercises: plan.items.length, sets: plan.items.reduce((n, i) => n + i.sets.length, 0), bests: exercises.filter((e) => e.record).length };
  const of = (n: number, word: string): Fact => ({ value: `${n}`, label: n === 1 ? word : `${word}s` });
  const facts: Fact[] = [
    timeFact(seconds),
    ...(count.sets > 0 ? [of(count.exercises, "exercise"), of(count.sets, "set")] : []),
    ...(count.bests > 0 ? [{ ...of(count.bests, "new best"), tone: "achievement" as const }] : []),
  ];

  return (
    <AfterWorkout
      workout={{
        activity: workout.activity,
        activityName: workout.variant === "calisthenics" ? "Calisthenics" : null,
        name: lifted ? plan.title : label,
        startedAt: new Date(startedAt).toISOString(),
        seconds,
        facts,
        climbs: plan.items.map((i) => ({ sets: i.sets.length, done: doneCount(i) })),
      }}
      server={kept}
      score={score}
      fresh={fresh}
      offline={offline}
      notice={notice}
      unsaved={
        <View style={styles.words}>
          <T variant="heading" accessibilityRole="header">
            Saved on this phone
          </T>
          <T tone="textSecondary">It uploads as soon as you&apos;re back online. You can leave this screen.</T>
        </View>
      }
      did={exercises.length > 0 ? <WhatYouDid exercises={exercises} unit={unit} action={{ label: "Save as routine", onPress: () => saveAsRoutine(plan) }} /> : null}
      measured={
        <View style={styles.measured}>
          <Measured seconds={seconds} metrics={metrics ?? []} app={health.attached?.source_name ?? null} />
          {health.available ? <HealthRecord health={health} /> : null}
        </View>
      }
      done={{ sets: plan.items.map((i) => i.sets.length), bests: count.bests }}
      healthConnected={health.connected}
      matched={health.status === "attached"}
      leave={{
        // It is safe on this phone and keeps uploading. The phone lets go of it once everything has reached the server.
        label: kept ? "Done" : "Back to home",
        hint: kept ? undefined : "The workout keeps uploading in the background",
        onPress: () => onLeave(clearFinishedWorkout),
      }}
    />
  );
}

const styles = StyleSheet.create({
  words: { gap: space.sm },
  measured: { gap: space.md },
});
