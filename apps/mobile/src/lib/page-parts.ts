import { isOffline, loadErrorMessage } from "./errors";

type Part<T> = { what: string; request: Promise<T> };
type Parts = Record<string, Part<unknown>>;
type Read<P extends Parts> = { [K in keyof P]: P[K] extends Part<infer T> ? T | null : never };

/** One part of a page: what it is, for the message when it can't be read ("your squad"), and its request. */
export const part = <T>(what: string, request: Promise<T>): Part<T> => ({ what, request });

/**
 * Reads the parts of a page at once. One that fails leaves only itself out: null, never a zero, a guess or somebody else's
 * results. `missing` has its name, because null can also be the answer. The message says what is missing, once for the whole page.
 */
export async function readParts<P extends Parts>(parts: P): Promise<{ parts: Read<P>; missing: string[]; error: string | null; offline: boolean }> {
  const failures: { key: string; what: string; error: unknown }[] = [];
  const read = await Promise.all(
    Object.entries(parts).map(async ([key, { what, request }]) => {
      try {
        return [key, await request];
      } catch (error) {
        failures.push({ key, what, error });
        return [key, null];
      }
    }),
  );
  const offline = failures.some((failure) => isOffline(failure.error));
  const error = offline
    ? "You’re offline. Some updates are unavailable until you reconnect."
    : failures.length > 0
      ? loadErrorMessage(failures.length > 1 ? "all updates" : failures[0].what, failures[0].error)
      : null;
  return { parts: Object.fromEntries(read), missing: failures.map((failure) => failure.key), error, offline };
}

/** What couldn't be read this time stays as it was before, under the message that says so. */
export const keepParts = <T extends object>(before: T, { parts, missing }: { parts: T; missing: string[] }): T =>
  Object.fromEntries(Object.entries(parts).map(([key, value]) => [key, missing.includes(key) ? before[key as keyof T] : value])) as T;
