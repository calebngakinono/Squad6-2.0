import { emailAuthProblem, type AuthProblem } from "./messages";

/**
 * What went wrong while resetting or changing a password. `asked`: what the server had just been given, because the
 * same "invalid" means a wrong code in one step and an old session in another.
 */
export function recoveryProblem(error: { message?: string; status?: number; code?: string } | null, asked: "email" | "code" | "password"): AuthProblem {
  const text = `${error?.code ?? ""} ${error?.message ?? ""}`.toLowerCase();
  if (asked === "code" && /expired|invalid|otp/.test(text)) {
    return { field: "code", message: "That code didn't work. Check it, or send a new one (each code works for one hour)." };
  }
  if (asked === "password" && /different from the old|same_password/.test(text)) {
    return { field: "password", message: "That's already your password. Choose a different one." };
  }
  return emailAuthProblem(error);
}
