// Plain-language messages for sign-in problems. Pure, so it is unit-tested.

export function socialSignInMessage(provider: "Apple" | "Google", error: unknown): string {
  const message = (error as { message?: string } | null)?.message ?? "";
  if (/is not enabled|unsupported provider/i.test(message)) {
    return `Sign in with ${provider} isn't switched on for this server yet. Use email for now.`;
  }
  if (/audience|client id|nonce/i.test(message)) {
    return `Sign in with ${provider} isn't set up correctly on the server yet. Use email for now.`;
  }
  if (/network|fetch/i.test(message)) return "Couldn't reach Squad Six. Check your connection and try again.";
  return `Sign in with ${provider} didn't work. Try again, or use email.`;
}

/** What went wrong and what to do about it. `field`: where to say it, or null when it is about none of them. */
export type AuthProblem = { field: "email" | "code" | "password" | null; message: string };

/** What's wrong with a new password, or null. The same rule as sign-up: at least 8 characters. */
export const passwordProblem = (password: string): string | null => (password.length < 8 ? "Use at least 8 characters." : null);

const BAD_EMAIL: AuthProblem = { field: "email", message: "That email address doesn't look right. Check it and try again." };

/** What to fix before asking the server, or null. An existing password is the server's to judge. */
export function credentialsProblem(mode: "sign-in" | "sign-up", email: string, password: string): AuthProblem | null {
  if (!/^\S+@\S+$/.test(email)) return BAD_EMAIL;
  const weak = mode === "sign-up" ? passwordProblem(password) : null;
  return weak ? { field: "password", message: weak } : null;
}

/** The server knows the account and is waiting for its email to be confirmed. */
export const needsConfirming = (error: { code?: string; message?: string } | null) =>
  error?.code === "email_not_confirmed" || /email not confirmed/i.test(error?.message ?? "");

// Email sign-up and sign-in: never the server's own wording. Matches Supabase Auth error codes first, then the
// older message text.
export function emailAuthProblem(error: unknown): AuthProblem {
  const e = (error ?? {}) as { code?: string; message?: string; name?: string; status?: number };
  const code = e.code ?? "";
  const message = e.message ?? "";
  if (code === "email_address_invalid" || /email address .* is invalid|unable to validate email/i.test(message)) return BAD_EMAIL;
  if (code === "user_already_exists" || code === "email_exists" || /already registered/i.test(message)) {
    return { field: "email", message: "That email already has an account. Sign in instead." };
  }
  if (code === "weak_password" || /password should/i.test(message)) {
    return { field: "password", message: "That password is too easy to guess. Use at least 8 characters, mixing words, numbers or symbols." };
  }
  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return { field: "password", message: "That email and password don't match. Try again, or tap Forgot password." };
  }
  if (needsConfirming(e)) {
    return { field: null, message: "Your email isn't confirmed yet. Open the link we sent, then try again." };
  }
  if (e.status === 429 || code.startsWith("over_") || /rate limit/i.test(message)) {
    return { field: null, message: "Too many tries in a row. Wait a minute, then try again." };
  }
  if (e.name === "AuthRetryableFetchError" || /network|fetch/i.test(message)) {
    return { field: null, message: "Couldn't reach Squad Six. Check your connection and try again." };
  }
  return { field: null, message: "Something went wrong on our side. Try again in a moment." };
}
