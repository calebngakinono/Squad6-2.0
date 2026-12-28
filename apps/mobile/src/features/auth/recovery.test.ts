import { describe, expect, it } from "vitest";
import { recoveryProblem } from "./recovery";

describe("recoveryProblem", () => {
  it("says a wrong or old code on the code", () => {
    for (const error of [{ message: "Token has expired or is invalid" }, { code: "otp_expired", message: "x" }]) {
      expect(recoveryProblem(error, "code")).toEqual({ field: "code", message: expect.stringMatching(/code didn't work/) });
    }
  });

  it("says what is wrong with the new password on the password", () => {
    expect(recoveryProblem({ message: "New password should be different from the old password." }, "password")).toEqual({
      field: "password",
      message: expect.stringMatching(/already your password/),
    });
    expect(recoveryProblem({ code: "weak_password" }, "password").field).toBe("password");
  });

  it("never blames the code once the code has worked", () => {
    expect(recoveryProblem({ code: "session_not_found", message: "invalid claim: session has expired" }, "password").field).toBeNull();
  });

  it("asks to wait after too many tries, and tells a lost connection from our own fault", () => {
    const wait = { status: 429, message: "For security purposes, you can only request this after 42 seconds." };
    expect(recoveryProblem(wait, "email").message).toMatch(/Too many tries/);
    expect(recoveryProblem({ message: "Network request failed" }, "email").message).toMatch(/connection/);
    expect(recoveryProblem({ status: 500, message: "Database error" }, "password").message).toMatch(/on our side/);
    expect(recoveryProblem(null, "password").message).toMatch(/on our side/);
  });
});
