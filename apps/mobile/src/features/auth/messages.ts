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

// Email sign-up and sign-in: what went wrong and what to do, never the server's own wording.
// Matches Supabase Auth error codes first, then the older message text.
export function emailAuthMessage(error: unknown): string {
  const e = (error ?? {}) as { code?: string; message?: string; name?: string };
  const code = e.code ?? "";
  const message = e.message ?? "";
  if (code === "email_address_invalid" || /email address .* is invalid|unable to validate email/i.test(message)) {
    return "That email address doesn't look right. Check it and try again.";
  }
  if (code === "user_already_exists" || code === "email_exists" || /already registered/i.test(message)) {
    return "That email already has an account. Sign in instead.";
  }
  if (code === "weak_password" || /password should/i.test(message)) {
    return "That password is too easy to guess. Use at least 8 characters, mixing words, numbers or symbols.";
  }
  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return "That email and password don't match. Try again, or tap Forgot password.";
  }
  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return "Please confirm your email first: open the link we sent, then sign in.";
  }
  if (code.startsWith("over_") || /rate limit/i.test(message)) {
    return "Too many tries in a row. Wait a minute, then try again.";
  }
  if (e.name === "AuthRetryableFetchError" || /network|fetch/i.test(message)) {
    return "Couldn't reach Squad Six. Check your connection and try again.";
  }
  return "Something went wrong on our side. Try again in a moment.";
}
