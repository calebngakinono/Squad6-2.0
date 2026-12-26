import { normalizeInviteCode } from "./errors";

/**
 * The invite code in a link that opened the app, or null. Accepts the app's own link
 * (squadsix://join?code=…) and the bare path Expo Router hands over (/join?code=…). Pure, so it is
 * unit-tested; never throws.
 */
export function inviteCodeFromPath(path: string): string | null {
  const match = /(?:^|[/:])join\?(?:[^#]*&)?code=([^&#\s]+)/i.exec(path);
  if (!match) return null;
  try {
    return normalizeInviteCode(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}

/** What belongs to a code in something typed or pasted. The whole invitation can be pasted too: its code is in there. */
export function inviteCharacters(typed: string): string {
  const written = /\bcode:\s*([a-z0-9]{4}[\s-]?[a-z0-9]{4})\b/i.exec(typed)?.[1];
  return inviteCodeFromPath(typed) ?? (written ? normalizeInviteCode(written) : null) ?? typed.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, "");
}
