// Plain-language messages for a request that failed, split by cause: this phone couldn't reach
// Squad Six (offline, flaky signal), or Squad Six answered with a problem on its side (an outage, a
// timeout). Telling someone to check their connection during a server outage sends them toggling
// wifi and blaming their phone. Pure, so it is unit-tested.

type ErrorLike = { message?: unknown; code?: unknown; name?: unknown } | null | undefined;

/**
 * True when the request never reached Squad Six. React Native's fetch throws "Network request
 * failed"; supabase-js passes that through as the message with an empty code.
 */
export function isOffline(error: unknown): boolean {
  const e = error as ErrorLike;
  const message = typeof e?.message === "string" ? e.message : "";
  return /network request failed|failed to fetch|fetch failed|network ?error|internet connection appears to be offline|request timed out/i.test(message);
}

/** "Couldn't load your squad." plus the cause and what to do. `what` is lowercase ("your squad"). */
export function loadErrorMessage(what: string, error: unknown): string {
  return `Couldn't load ${what}. ${causeMessage(error)}`;
}

// Refusals the database can give for anything people write (the moderation migration, 2026-12-15).
const MODERATION: Record<string, string> = {
  content_not_allowed: "That includes words Squad Six doesn't allow. Change it and try again.",
  account_suspended: "Your account is suspended, so you can't post, comment or send messages. Contact support@squad6.app.",
};

/** The cause and what to do, for any request that failed for a reason the app has no code for. */
export function causeMessage(error: unknown): string {
  const e = error as ErrorLike;
  const code = typeof e?.message === "string" ? e.message.trim() : "";
  if (MODERATION[code]) return MODERATION[code];
  return isOffline(error)
    ? "You seem to be offline. Try again once you're connected."
    : "Squad Six is having trouble on our side. Try again in a minute.";
}
