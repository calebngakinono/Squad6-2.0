import { describe, expect, it } from "vitest";
import { formGuide } from "./form";
import { EXERCISES } from "./library";

describe("form guides", () => {
  it("covers every library exercise with steps and mistakes", () => {
    for (const e of EXERCISES) {
      const g = formGuide(e);
      expect(g.steps.length, e.id).toBeGreaterThanOrEqual(2);
      expect(g.mistakes.length, e.id).toBeGreaterThanOrEqual(1);
    }
  });
});
