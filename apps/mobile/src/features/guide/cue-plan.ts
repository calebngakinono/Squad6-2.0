import { formatTarget } from "./format";
import { position, type GuideStep, type Mark } from "./model";

// When the phone is locked, the screen can't show the next step, so each step change is also a local
// notification. Time steps are known in advance and scheduled ahead; a distance step's end can't be
// known, so scheduling stops there (it is cued live from GPS updates instead). Pure, so it is tested.

export type Cue = { inSec: number; title: string; body: string };

const MAX_CUES = 50; // iOS keeps at most 64 pending notifications per app

/** What to announce at the start of step `index` (or when the plan is done). */
export function cueFor(steps: readonly GuideStep[], index: number, miles: boolean): { title: string; body: string } {
  const step = steps[index];
  if (!step) return { title: "Plan complete", body: "Keep going as long as you like, or finish your workout." };
  const next = steps[index + 1];
  const length = step.target.kind === "open" ? "Tap Next when you're ready" : formatTarget(step.target, miles);
  return { title: step.label, body: `${length}${next ? ` · Then: ${next.label}` : " · Last step"}` };
}

/**
 * The step changes still ahead whose time is known, counted in seconds from now (the workout is running).
 * Stops at the first step that ends by distance or by a tap, and after the plan's end.
 */
export function upcomingCues(steps: readonly GuideStep[], marks: readonly Mark[], activeSec: number, distM: number | null, miles: boolean): Cue[] {
  const pos = position(steps, marks, activeSec, distM);
  if (pos.complete || pos.left.kind !== "time") return [];
  const cues: Cue[] = [];
  let at = pos.left.seconds;
  for (let i = pos.index + 1; i <= steps.length && cues.length < MAX_CUES; i++) {
    cues.push({ inSec: Math.max(1, Math.round(at)), ...cueFor(steps, i, miles) });
    const t = steps[i]?.target;
    if (!t || t.kind !== "time") break;
    at += t.seconds;
  }
  return cues;
}
