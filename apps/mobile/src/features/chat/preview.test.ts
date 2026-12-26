import { describe, expect, it } from "vitest";
import { chatPreview } from "./preview";

describe("chatPreview", () => {
  const text = { kind: "text" as const, body: "See  you\nat 6?", workout: null };

  it("puts what was said on one line, after who said it", () => {
    expect(chatPreview(text, "Noor")).toBe("Noor: See you at 6?");
  });

  it("says what a workout or a photo was", () => {
    const workout = { activity: "strength", active_minutes: 47, local_date: "2026-12-25", outcome: "counted" as const, points: 120 };
    expect(chatPreview({ kind: "workout", body: null, workout }, "You")).toBe("You shared a workout ∙ Gym ∙ 47 min");
    expect(chatPreview({ kind: "workout", body: null, workout: { ...workout, name: "Basketball" } }, "Eli")).toBe("Eli shared a workout ∙ Basketball ∙ 47 min");
    expect(chatPreview({ kind: "photo", body: null, workout: null }, "Eli")).toBe("Eli sent a photo");
  });

  it("prefers a photo's caption", () => {
    expect(chatPreview({ kind: "photo", body: "Sunrise run", workout: null }, "Eli")).toBe("Eli: Sunrise run");
  });
});
