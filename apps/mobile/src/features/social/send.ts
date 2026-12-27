import { deletePost, publish, shareAchievement, shareSeason, shareWorkout, type Visibility } from "./api";
import type { Enclosed } from "./compose";

export type Written = { what: Enclosed | null; body: string; visibility: Visibility };

const STOPPED = "stopped";
export const wasStopped = (e: unknown) => e instanceof Error && e.message === STOPPED;

/**
 * Sends a post on its way. `id` is the post's once it is out. `stop` calls it back, whatever it is doing right now: nothing of it
 * stays, and a post that got there all the same is deleted again.
 */
export function send(userId: string, written: Written): { id: Promise<string>; stop: () => void } {
  const calledBack = new AbortController();
  const sent = deliver(userId, written, calledBack.signal);
  const id = new Promise<string>((out, failed) => {
    calledBack.signal.addEventListener("abort", () => failed(new Error(STOPPED)));
    sent.then(out, failed);
  });
  return {
    id,
    stop: () => {
      calledBack.abort();
      sent.then(deletePost).catch(() => {});
    },
  };
}

function deliver(userId: string, { what, body, visibility }: Written, signal: AbortSignal): Promise<string> {
  switch (what?.kind) {
    case "workout":
      return shareWorkout(what.id, body, visibility);
    case "achievement":
      return shareAchievement(what.card.achievement, body, visibility);
    case "season":
      return shareSeason(what.card, body, visibility);
    default:
      return publish(userId, { body, visibility, media: what ?? null }, signal);
  }
}
