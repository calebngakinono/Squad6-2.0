import type { Method } from "./library";
import { useMemo } from "react";
import type { Plan } from "./plan";
import { goalLabel, goalOf, nextSessionIndex, planSessions, type Setup } from "./setup";
import { newId, useStrength } from "./store";
import { focusById, suggestWorkout, type Focus } from "./templates";

/** Today's gym session as Home and the Gym screen show it. */
export type GymToday = {
  setup: Setup;
  /** The training method, for naming the program (Gym or Calisthenics). */
  method: Method;
  /** The weekly plan's sessions (empty without a plan). */
  sessions: Focus[];
  /** Which plan session is next (0 without a plan). */
  nextIndex: number;
  focus: Focus | null;
  /** Today's workout, built from the focus, equipment and what was lifted last time. */
  plan: Plan | null;
  /** The plan session this is, so starting it moves the plan on; undefined for a one-off or the usual focus. */
  planDay: number | undefined;
  /** "Session 2 of 6 · Build muscle", "Today's pick" or "Your usual". */
  where: string;
};

/**
 * Today's gym session for this account: the next session of the weekly plan, a focus picked for today only,
 * or the usual focus. Null until the gym setup questions have been answered.
 */
export function useGymToday(userId: string, todayFocus: string | null = null): GymToday | null {
  const s = useStrength(userId);
  const setup = s.prefs.setup;
  const sessions = useMemo(() => (setup?.mode === "plan" ? planSessions(setup.goal, setup.days) : []), [setup]);
  const nextIndex = nextSessionIndex(sessions.length, s.prefs.progress, s.finishes);
  const picked = focusById(todayFocus);
  const focus = picked ?? (setup?.mode === "plan" ? (sessions[nextIndex] ?? null) : setup ? focusById(setup.focus) : null);
  const { level, unit, history } = s;
  const goal = goalOf(setup);
  const ctx = useMemo(() => ({ level, unit, history, newId, goal }), [level, unit, history, goal]);
  const plan = useMemo(() => (focus ? suggestWorkout(focus, s.kit, ctx) : null), [focus, s.kit, ctx]);
  if (!setup) return null;
  const planDay = setup.mode === "plan" && !picked ? nextIndex : undefined;
  const where = picked ? "Today's pick" : setup.mode === "plan" ? `Session ${nextIndex + 1} of ${sessions.length} · ${goalLabel(setup.goal)}` : "Your usual";
  return { setup, sessions, nextIndex, focus: focus ?? null, plan, planDay, where, method: s.prefs.method };
}
