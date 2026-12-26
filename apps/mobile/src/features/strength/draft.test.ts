import { beforeEach, describe, expect, it, vi } from "vitest";
import { changedPlan, clearDrafts, dropDraft, followsProgram, isChanged, openSession, sessionKey, setDraft, updateDraft, useDraft, useDrafts } from "./draft";
import type { Plan } from "./plan";

// The store is read through hooks; here they simply return what it holds.
vi.mock("react", () => ({ useSyncExternalStore: (_subscribe: unknown, get: () => unknown) => get() }));

const plan = (title: string): Plan => ({ title, focus: null, items: [] });
const rename = (title: string) => updateDraft((p) => ({ ...p, title }));
const monday = sessionKey("full_a", 0);

describe("changes before a workout starts", () => {
  beforeEach(clearDrafts);

  it("stay with their session while other plans are opened", () => {
    openSession(monday, plan("Full body A"));
    rename("Without squats");
    setDraft({ plan: plan("Last workout again"), routineId: null });
    rename("Shorter");
    expect(useDraft()?.plan.title).toBe("Shorter");
    // Opened again to change something else: the first change is still there.
    openSession(monday, plan("Full body A"));
    expect(useDraft()?.plan.title).toBe("Without squats");
  });

  it("don't hide the program while there are none", () => {
    // Opened, then left out of the program because it hurt: the session follows the program without it.
    openSession(monday, plan("Full body A"));
    expect(followsProgram()).toBe(true);
    expect(changedPlan(useDrafts(), monday)).toBeUndefined();
    openSession(monday, plan("Full body A, made again"));
    expect(useDraft()?.plan.title).toBe("Full body A, made again");
    rename("Without squats");
    expect(followsProgram()).toBe(false);
    expect(changedPlan(useDrafts(), monday)?.title).toBe("Without squats");
    // A one-off never follows it.
    setDraft({ plan: plan("My workout"), routineId: null });
    expect(followsProgram()).toBe(false);
  });

  it("replace a one-off with the next one", () => {
    setDraft({ plan: plan("Last workout again"), routineId: null });
    setDraft({ plan: plan("My workout"), routineId: null });
    expect(Object.values(useDrafts()).map((d) => d.plan.title)).toEqual(["My workout"]);
  });

  it("count only once something was changed, and can be undone", () => {
    openSession(monday, plan("Full body A"));
    expect(isChanged(useDrafts()[monday])).toBe(false);
    rename("Without squats");
    expect(isChanged(useDrafts()[monday])).toBe(true);
    dropDraft(monday);
    expect(isChanged(useDrafts()[monday])).toBe(false);
    expect(useDraft()).toBeNull();
  });

  it("are gone once a workout starts or the program changes", () => {
    openSession(monday, plan("Full body A"));
    setDraft({ plan: plan("My workout"), routineId: null });
    clearDrafts();
    expect(useDrafts()).toEqual({});
    rename("Nothing is open");
    expect(useDraft()).toBeNull();
  });

  it("tell the same session apart by its place in the week and from a pick for today", () => {
    expect(new Set([sessionKey("full_a", 0), sessionKey("full_a", 2), sessionKey("full_a")]).size).toBe(3);
  });
});
