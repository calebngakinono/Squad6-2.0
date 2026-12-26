// What one page has read and the next one can start with. It lasts while the app runs, and only for whoever is signed in: the
// next account on this phone may not see all that the last one did.
const kept = new Set<Map<string, unknown>>();

export function remembered<T>(): Map<string, T> {
  const values = new Map<string, T>();
  kept.add(values);
  return values;
}

/** Somebody signed out. */
export function forgetAll() {
  for (const values of kept) values.clear();
}
