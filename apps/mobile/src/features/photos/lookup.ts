import { useEffect, useSyncExternalStore } from "react";

// A small shared cache for facts looked up by id in batches (profile pictures, squad pictures, certified
// athletes): every screen asks for the ids it shows, the asks of one moment go out as one request of at
// most 100, and answers are kept for a few minutes. Something I just changed can be set straight away.

const FRESH_MS = 5 * 60 * 1000;

export type IdLookup<V> = {
  /** Values for these ids (missing until looked up). */
  use: (ids: readonly (string | null | undefined)[]) => Record<string, V>;
  /** Records a value I just changed, so every screen shows it at once. */
  remember: (id: string, value: V) => void;
};

/** `fetch` answers a batch of ids; ids it leaves out get `empty`. */
export function createIdLookup<V>(fetch: (ids: string[]) => Promise<Map<string, V>>, empty: V): IdLookup<V> {
  const known = new Map<string, { value: V; at: number }>();
  const listeners = new Set<() => void>();
  let version = 0;
  const notify = () => {
    version++;
    listeners.forEach((l) => l());
  };
  let queue = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  function request(ids: string[]) {
    const now = Date.now();
    for (const id of ids) {
      const hit = known.get(id);
      if (!hit || now - hit.at > FRESH_MS) queue.add(id);
    }
    if (queue.size === 0 || timer) return;
    // Gather the ids every screen asks for in the same moment into one request.
    timer = setTimeout(async () => {
      const batch = [...queue].slice(0, 100);
      queue = new Set([...queue].slice(100));
      timer = null;
      let found: Map<string, V>;
      try {
        found = await fetch(batch);
      } catch {
        return;
      }
      const at = Date.now();
      for (const id of batch) known.set(id, { value: found.has(id) ? found.get(id)! : empty, at });
      notify();
      if (queue.size) request([]);
    }, 30);
  }

  function use(ids: readonly (string | null | undefined)[]): Record<string, V> {
    const key = ids.filter(Boolean).join(",");
    useSyncExternalStore(
      (l) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
      () => version,
    );
    useEffect(() => {
      if (key) request(key.split(","));
    }, [key]);
    const out: Record<string, V> = {};
    for (const id of ids) if (id && known.has(id)) out[id] = known.get(id)!.value;
    return out;
  }

  return {
    use,
    remember: (id, value) => {
      known.set(id, { value, at: Date.now() });
      notify();
    },
  };
}
