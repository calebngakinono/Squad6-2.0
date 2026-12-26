import { z } from "zod";

// Direct messages between two athletes who follow each other (Caleb, 2026-12-10). The rules live in
// Postgres (supabase/migrations/*_direct_messages.sql); these schemas check what comes back.

export const dmMessageSchema = z.object({
  id: z.string(),
  thread_id: z.string(),
  sender_id: z.string(),
  body: z.string().nullable(),
  created_at: z.string(),
  deleted_at: z.string().nullable(),
});
export type DmMessage = z.infer<typeof dmMessageSchema>;

export const dmInboxRowSchema = z.object({
  thread_id: z.string(),
  other_id: z.string(),
  other_name: z.string().nullable(),
  other_avatar: z.string().nullable(),
  last_body: z.string().nullable(),
  last_at: z.string(),
  last_from_me: z.boolean(),
  unread: z.number().int(),
  can_send: z.boolean(),
});
export type DmInboxRow = z.infer<typeof dmInboxRowSchema>;

export const dmThreadInfoSchema = z.object({
  other_id: z.string(),
  other_name: z.string().nullable(),
  other_avatar: z.string().nullable(),
  can_send: z.boolean(),
});
export type DmThreadInfo = z.infer<typeof dmThreadInfoSchema>;

// Any 8-4-4-4-12 id: the demo athletes' ids are md5-shaped, not version-4 UUIDs.
export const dmIdSchema = z.guid();
export const dmInboxSchema = z.array(dmInboxRowSchema);
export const dmThreadInfoListSchema = z.array(dmThreadInfoSchema);
export const dmFlagSchema = z.boolean();
export const dmCountSchema = z.number().int().min(0);

/** What the person types, checked before it is sent (the server checks again). */
export const dmDraftSchema = z.string().trim().min(1, "message_empty").max(2000, "message_too_long");

/** Newest first, one copy of each message (a realtime update replaces the older copy). */
export function mergeDms(current: DmMessage[], incoming: DmMessage[]): DmMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0));
}

/** The inbox line under a name: "You: see you at 6" or the message, "Message deleted" when it was. */
export function dmPreview(row: Pick<DmInboxRow, "last_body" | "last_from_me">): string {
  const text = row.last_body?.replace(/\s+/g, " ").trim() || "Message deleted";
  return row.last_from_me ? `You: ${text}` : text;
}

/** When a message came, as short as a list has room for: "3:05 PM" today, "Tue" this week, "Nov 27" before that. */
export function messageTime(iso: string, now: Date): string {
  const at = new Date(iso);
  if (at.toDateString() === now.toDateString()) return at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (now.getTime() - at.getTime() < 6 * 86_400_000) return at.toLocaleDateString("en-US", { weekday: "short" });
  return at.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
