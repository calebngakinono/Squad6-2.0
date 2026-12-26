import Storage from "expo-sqlite/kv-store";

// Which awards got their colors on this phone. One that came while nobody was looking, because a month closed or a workout was
// checked later, waits as a first proof and gets them when it is opened. After two weeks it simply has them.

const KEY = "awards.opened";
/** More than anybody earns in two weeks. */
const KEEP = 100;
const DAYS = 14;

let opened: Set<string> | null = null;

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
  try {
    Storage.setItemSync(KEY, JSON.stringify([...opened]));
  } catch {
    // It is remembered until the app is closed.
  }
}

/** Whether an award of mine, or of my squad, still waits to be opened here. */
export const isNew = ({ id, earned_at }: { id: string; earned_at: string }, now = new Date()) =>
  !wasOpened(id) && now.getTime() - Date.parse(earned_at) < DAYS * 86_400_000;
