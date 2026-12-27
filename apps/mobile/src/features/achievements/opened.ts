import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";

// Which awards got their colors on this phone. One that came while nobody was looking, because a month closed or a workout was
// checked later, waits as a first proof and gets them when it is opened. After two weeks it simply has them. The seasons and
// months whose results have been looked at are remembered here as well.

const KEY = "awards.opened";
/** More than anybody earns in two weeks. */
const KEEP = 100;
const DAYS = 14;

let opened: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();

function all() {
  if (opened) return opened;
  let kept: unknown;
  try {
    kept = JSON.parse(Storage.getItemSync(KEY) ?? "[]");
  } catch {
    // Nothing is lost: at most one print gets its colors twice.
  }
  return (opened = new Set(Array.isArray(kept) ? kept.filter((id) => typeof id === "string") : []));
}

export const wasOpened = (id: string) => all().has(id);

export function setOpened(id: string) {
  if (wasOpened(id)) return;
  opened = new Set([...all(), id].slice(-KEEP));
  for (const tell of listeners) tell();
  try {
    Storage.setItemSync(KEY, JSON.stringify([...opened]));
  } catch {
    // It is remembered until the app is closed.
  }
}

/** What came before this isn't new any more. */
export const newSince = (now = new Date()) => new Date(now.getTime() - DAYS * 86_400_000).toISOString();

type Dated = { id: string; earned_at: string };
const waits = (ids: ReadonlySet<string>, { id, earned_at }: Dated, now = new Date()) => !ids.has(id) && now.getTime() - Date.parse(earned_at) < DAYS * 86_400_000;

/** Whether an award of mine, or of my squad, still waits to be opened here. */
export const isNew = (award: Dated) => waits(all(), award);

/** The same for a page under the one that opens it: an award there has its colors as soon as somebody comes back. */
export function useIsNew(): (award: Dated) => boolean {
  const ids = useSyncExternalStore(listen, all);
  return (award) => waits(ids, award);
}
const listen = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
