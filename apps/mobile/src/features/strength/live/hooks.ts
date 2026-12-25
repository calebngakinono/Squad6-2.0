import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useIsFocused } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { endRestIfOver, refreshRestCue, type LocalWorkout } from "@/features/workout/store";
import { haptic } from "@/lib/haptics";
import { watchWorkout } from "@/lib/notifications";
import { scheduleCue } from "../cue";
import { holdPhase, type Hold } from "../hold";
import { REST_OVER_S, restPhase, type Rest } from "../rest";

/** Coming back to the app this long after a rest ended is no reason for a buzz. */
const LATE = 2000;

/**
 * Where a rest is. It renders when that changes and not every second, says when a rest is up, with a buzz and to a screen
 * reader, and clears it once that is old news.
 */
export function useRestPhase(rest: Rest | null, next: string) {
  const [now, setNow] = useState(() => Date.now());
  const phase = restPhase(rest, now);
  const before = useRef(phase);
  const over = useEffectEvent(() => {
    if (!rest || Date.now() - rest.endsAt > LATE) return;
    haptic.success();
    AccessibilityInfo.announceForAccessibility(`The rest is up. ${next}`);
  });
  useEffect(() => {
    if (before.current === "running" && phase === "over") over();
    before.current = phase;
  }, [phase]);
  useEffect(() => {
    if (!rest) return;
    if (!phase) {
      endRestIfOver(rest.startedAt);
      return;
    }
    const until = phase === "running" ? rest.endsAt : rest.endsAt + REST_OVER_S * 1000;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, until - Date.now()));
    return () => clearTimeout(timer);
  }, [rest, phase]);
  return phase;
}

/** Where a timed set is. Like the rest: it renders when that changes, with a buzz at the start and at what it aims for. */
export function useHold(hold: Hold | null, what: string) {
  const [now, setNow] = useState(() => Date.now());
  const phase = holdPhase(hold, now);
  const before = useRef(phase);
  useEffect(() => {
    const from = before.current;
    before.current = phase;
    if (phase === "holding" && from === "ready") {
      haptic.success();
      AccessibilityInfo.announceForAccessibility("Go");
    } else if (phase === "reached" && from === "holding") {
      haptic.success();
      AccessibilityInfo.announceForAccessibility(`${hold?.aim} seconds. Stop when you're done.`);
    }
  }, [phase, hold]);
  useEffect(() => {
    if (!hold || phase === "reached" || (phase === "holding" && !hold.aim)) return;
    const until = phase === "ready" ? hold.goAt : hold.goAt + (hold.aim ?? 0) * 1000;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, until - Date.now()));
    return () => clearTimeout(timer);
  }, [hold, phase]);
  useEffect(() => {
    if (!hold?.aim) return;
    void scheduleCue((hold.goAt - Date.now()) / 1000 + hold.aim, `That's ${hold.aim} seconds`, what);
    // What comes after it, or instead of it, is a rest or nothing.
    return refreshRestCue;
  }, [hold, what]);
  return phase;
}

const AWAKE = "squadsix.workout";
/** Without a set for this long, the screen may go dark: someone forgot the workout, or went for a run. */
const AWAKE_FOR = 10 * 60_000;

/**
 * Keeps the screen on while a workout is being logged on it, so nobody unlocks a phone between two sets. While its countdown
 * is in sight, the end of a rest needs no banner, only its sound.
 */
export function useInFront(workout: LocalWorkout, running: boolean) {
  const inFront = useIsFocused();
  useEffect(() => {
    watchWorkout(inFront);
    return () => watchWorkout(false);
  }, [inFront]);
  const until = Math.max(...workout.events.map((e) => e.at), ...workout.sets.map((s) => s.at), workout.rest?.endsAt ?? 0) + AWAKE_FOR;
  useEffect(() => {
    const left = until - Date.now();
    if (!running || !inFront || left <= 0) return;
    const sleep = () => void deactivateKeepAwake(AWAKE).catch(() => {});
    void activateKeepAwakeAsync(AWAKE).catch(() => {});
    const timer = setTimeout(sleep, left);
    return () => {
      clearTimeout(timer);
      sleep();
    };
  }, [running, inFront, until]);
}
