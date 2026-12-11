import {
  dmCountSchema,
  dmDraftSchema,
  dmFlagSchema,
  dmIdSchema,
  dmInboxSchema,
  dmMessageSchema,
  dmThreadInfoListSchema,
  type DmInboxRow,
  type DmMessage,
  type DmThreadInfo,
} from "@squad-six/shared";
import { causeMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

// Direct messages between two athletes who follow each other. Reads go through row-level security
// (only the two people); every write is a server function that checks the mutual follow and blocks.

export const DM_PAGE = 40;
const COLUMNS = "id, thread_id, sender_id, body, created_at, deleted_at";

type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const rpc = (fn: string, args?: Record<string, unknown>) => (supabase as unknown as { rpc: Rpc }).rpc(fn, args);
const uuid = dmIdSchema;

async function call(fn: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await rpc(fn, args);
  if (error) throw error;
  return data;
}

const parseMessages = (rows: unknown[] | null): DmMessage[] =>
  (rows ?? []).flatMap((r) => {
    const p = dmMessageSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });

/** A page of one conversation, newest first; `before` pages further back. */
export async function loadDms(threadId: string, before?: string): Promise<DmMessage[]> {
  let q = supabase.from("dm_messages").select(COLUMNS).eq("thread_id", uuid.parse(threadId)).order("created_at", { ascending: false }).limit(DM_PAGE);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  if (error) throw error;
  return parseMessages(data);
}

export async function loadInbox(): Promise<DmInboxRow[]> {
  const data = await call("my_dm_inbox");
  return dmInboxSchema.parse(data ?? []);
}

export async function loadThreadInfo(threadId: string): Promise<DmThreadInfo> {
  const data = await call("dm_thread_info", { thread: uuid.parse(threadId) });
  const row = dmThreadInfoListSchema.parse(data ?? [])[0];
  if (!row) throw new Error("thread_not_found");
  return row;
}

export const dmApi = {
  canMessage: async (userId: string) => dmFlagSchema.parse(await call("dm_can_message", { target: uuid.parse(userId) })),
  open: async (userId: string) => uuid.parse(await call("open_dm", { target: uuid.parse(userId) })),
  send: async (threadId: string, body: string) => {
    const clean = dmDraftSchema.parse(body);
    const row = dmMessageSchema.parse(await call("send_dm", { thread: uuid.parse(threadId), body: clean }));
    return row;
  },
  remove: async (messageId: string) => void (await call("delete_dm", { target: uuid.parse(messageId) })),
  report: async (messageId: string) => void (await call("report_dm", { target: uuid.parse(messageId) })),
  markRead: async (threadId: string) => void (await call("mark_dm_read", { thread: uuid.parse(threadId) })),
  unread: async () => dmCountSchema.parse(await call("my_dm_unread")),
};

const MESSAGES: Record<string, string> = {
  not_mutual: "You can message each other when you both follow each other.",
  thread_not_found: "This conversation isn't available.",
  message_not_found: "That message isn't available any more.",
  not_allowed: "Only the sender can delete a message.",
  message_empty: "Write a message first.",
  message_too_long: "That's too long. Keep it under 2,000 characters.",
  slow_down: "You're sending a lot. Wait a moment and try again.",
};

export function dmErrorMessage(e: unknown): string {
  const raw = (e as { message?: string })?.message ?? "";
  // A draft the shared schema refused carries its reason as the issue message.
  const issue = (e as { issues?: { message?: string }[] })?.issues?.[0]?.message;
  return MESSAGES[issue ?? raw] ?? `Couldn't send. ${causeMessage(e)}`;
}
