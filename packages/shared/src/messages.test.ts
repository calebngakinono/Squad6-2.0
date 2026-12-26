import { describe, expect, it } from "vitest";
import { dmDraftSchema, dmIdSchema, dmPreview, mergeDms, messageTime, type DmMessage } from "./messages";

const msg = (id: string, at: string, body: string | null = "hi"): DmMessage => ({
  id,
  thread_id: "t",
  sender_id: "s",
  body,
  created_at: at,
  deleted_at: body ? null : at,
});

describe("direct messages", () => {
  it("merges newest first and lets an update replace the older copy", () => {
    const merged = mergeDms([msg("a", "2026-12-10T10:00:00Z"), msg("b", "2026-12-10T11:00:00Z")], [msg("a", "2026-12-10T10:00:00Z", null), msg("c", "2026-12-10T12:00:00Z")]);
    expect(merged.map((m) => m.id)).toEqual(["c", "b", "a"]);
    expect(merged[2].body).toBeNull();
  });

  it("previews the last message for the inbox", () => {
    expect(dmPreview({ last_body: "Run  at\n6?", last_from_me: false })).toBe("Run at 6?");
    expect(dmPreview({ last_body: "In.", last_from_me: true })).toBe("You: In.");
    expect(dmPreview({ last_body: null, last_from_me: false })).toBe("Message deleted");
  });

  it("says when a message came, shorter the older it is", () => {
    const now = new Date(2026, 11, 25, 18, 0);
    const at = (day: number, month = 11) => new Date(2026, month, day, 15, 5).toISOString();
    expect(messageTime(at(25), now)).toMatch(/^3:05\sPM$/);
    expect(messageTime(at(22), now)).toBe("Tue");
    expect(messageTime(at(27, 10), now)).toBe("Nov 27");
  });

  it("checks a draft before it is sent", () => {
    expect(dmDraftSchema.parse("  hey  ")).toBe("hey");
    expect(dmDraftSchema.safeParse("   ").error?.issues[0]?.message).toBe("message_empty");
    expect(dmDraftSchema.safeParse("x".repeat(2001)).error?.issues[0]?.message).toBe("message_too_long");
  });

  it("accepts any 8-4-4-4-12 id (demo ids are md5-shaped)", () => {
    expect(dmIdSchema.safeParse("ca6bcdc5-f4c3-d9aa-f800-df287e7212af").success).toBe(true);
    expect(dmIdSchema.safeParse("not-an-id").success).toBe(false);
  });
});
