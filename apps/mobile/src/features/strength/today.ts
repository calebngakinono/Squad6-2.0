import { useMemo } from "react";
import type { Method } from "./library";
import type { Plan } from "./plan";
import { buildProgram, type Program, type ProgramSession } from "./program";
import { dayLine, programDay, type ProgramDay } from "./schedule";
import { DEFAULT_MINUTES, goalLabel, nextSessionIndex, type Setup } from "./setup";
import { newId, useStrength } from "./store";
import { focusById, suggestWorkout, type BuildContext, type Focus } from "./templates";

/** Today's training as Home and the Workout section show it. */
export type GymToday = {
  setup: Setup;
  /** The training method, for naming the program (Gym or Calisthenics). */
  method: Method;
  program: Program;
  /** The week's sessions, in order. */
  sessions: ProgramSession[];
  /** Which session is next. */
  nextIndex: number;
  /** A focus picked for today only ("Train something else"), else null. */
  focus: Focus | null;
  /** Today's workout: the next session, or the focus picked for today. */
  plan: Plan | null;
  /** The program session this is, so starting it moves the program on; undefined for a one-off. */
  planDay: number | undefined;
  /** Where the week stands (rest day, missed a day, back after a break…). */
  day: ProgramDay;
  /** "Today: Upper A", "Rest day. Lower A is on Thursday", "Today's pick"… */
  line: string;
  /** "Session 2 of 4 · Build muscle" or "Today's pick". */
  where: string;
};

/** What a program is built with besides the setup: experience, units, past lifts and the person's own changes. */
export function useProgramContext(userId: string, now: Date = new Date()): BuildContext {
  const { level, unit, history, prefs } = useStrength(userId);
  const { overrides } = prefs;
  // By the day: easing back in after a break is decided per day, and the program isn't rebuilt every render.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return useMemo(
    () => ({ level, unit, history, newId, now: today, swaps: overrides.swaps, pain: new Set(overrides.pain.map((p) => p.id)) }),
    [level, unit, history, today, overrides],
  );
}

/**
 * Today's training for this account: the next session of the program, or a focus picked for today only.
 * Null until the program setup has been answered.
 */
export function useGymToday(userId: string, todayFocus: string | null = null, now: Date = new Date()): GymToday | null {
  const s = useStrength(userId);
  const setup = s.prefs.setup;
  const { level, kit } = s;
  const method = s.prefs.method;
  const ctx = useProgramContext(userId, now);
  const program = useMemo(
    () =>
      setup
        ? buildProgram(
            { method, kit, level, goal: setup.goal, days: setup.days, minutes: setup.minutes ?? DEFAULT_MINUTES, split: setup.split, priorities: setup.priorities, limitations: setup.limitations },
            ctx,
          )
        : null,
    [setup, method, kit, level, ctx],
  );
  const picked = focusById(todayFocus) ?? null;
  const pickedPlan = useMemo(
    () => (picked && setup ? suggestWorkout(picked, kit, { ...ctx, goal: setup.goal, limitations: setup.limitations }, setup.minutes ?? DEFAULT_MINUTES) : null),
    [picked, setup, kit, ctx],
  );
  if (!setup || !program) return null;
  const sessions = program.sessions;
  const nextIndex = nextSessionIndex(sessions.length, s.prefs.progress, s.finishes);
  const next = sessions[nextIndex];
  const day = programDay({ weekdays: setup.weekdays, finishes: s.finishes, setupAt: s.prefs.progress?.at ?? 0, now });
  return {
    setup,
    method,
    program,
    sessions,
    nextIndex,
    focus: picked,
    plan: pickedPlan ?? next?.plan ?? null,
    planDay: picked ? undefined : nextIndex,
    day,
    line: picked ? `Today's pick: ${picked.label}` : dayLine(day, next?.label ?? "your next session", now),
    where: picked ? "Today's pick" : `Session ${nextIndex + 1} of ${sessions.length} · ${goalLabel(setup.goal)}`,
  };
}
