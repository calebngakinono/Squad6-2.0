import { describe, expect, it } from "vitest";
import { emailAuthMessage, socialSignInMessage } from "./messages";

describe("socialSignInMessage", () => {
  it("explains a provider that is not switched on", () => {
    expect(socialSignInMessage("Apple", { message: "Provider (issuer \"https://appleid.apple.com\") is not enabled" })).toMatch(/isn't switched on/);
  });

  it("explains a server set up with the wrong client ID or nonce setting", () => {
    expect(socialSignInMessage("Google", { message: "Unacceptable audience in id_token" })).toMatch(/isn't set up correctly/);
    expect(socialSignInMessage("Google", { message: "Passed nonce and nonce in id_token should either both exist or not." })).toMatch(/set up correctly/);
  });

  it("falls back to a friendly message", () => {
    expect(socialSignInMessage("Google", new Error("TypeError: Network request failed"))).toMatch(/connection/);
    expect(socialSignInMessage("Apple", undefined)).toBe("Sign in with Apple didn't work. Try again, or use email.");
  });
});

describe("emailAuthMessage", () => {
  it("names the problem and the fix for each common sign-up and sign-in failure", () => {
    expect(emailAuthMessage({ code: "email_address_invalid", message: 'Email address "a@b" is invalid' })).toBe(
      "That email address doesn't look right. Check it and try again.",
    );
    expect(emailAuthMessage({ code: "user_already_exists", message: "User already registered" })).toMatch(/already has an account.*Sign in/);
    expect(emailAuthMessage({ code: "email_exists", message: "" })).toMatch(/already has an account/);
    expect(emailAuthMessage({ code: "weak_password", message: "" })).toMatch(/password is too easy to guess/);
    expect(emailAuthMessage({ code: "invalid_credentials", message: "Invalid login credentials" })).toMatch(/don't match.*Forgot password/);
    expect(emailAuthMessage({ code: "email_not_confirmed", message: "" })).toMatch(/confirm your email/);
    expect(emailAuthMessage({ code: "over_request_rate_limit", message: "" })).toMatch(/Too many tries/);
    expect(emailAuthMessage({ code: "over_email_send_rate_limit", message: "" })).toMatch(/Too many tries/);
  });

  it("recognises older servers that only send a message", () => {
    expect(emailAuthMessage({ message: "Invalid login credentials" })).toMatch(/don't match/);
    expect(emailAuthMessage({ message: "User already registered" })).toMatch(/already has an account/);
  });

  it("explains a lost connection", () => {
    expect(emailAuthMessage(new Error("TypeError: Network request failed"))).toMatch(/connection/);
    expect(emailAuthMessage({ name: "AuthRetryableFetchError", message: "Failed to fetch" })).toMatch(/connection/);
  });

  it("never shows raw server text", () => {
    expect(emailAuthMessage({ code: "unexpected_failure", message: "Database error saving new user" })).toBe(
      "Something went wrong on our side. Try again in a moment.",
    );
    expect(emailAuthMessage(null)).toBe("Something went wrong on our side. Try again in a moment.");
  });
});
