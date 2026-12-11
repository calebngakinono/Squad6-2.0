import { dmMessageSchema, mergeDms, type DmMessage } from "@squad-six/shared";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { supabase } from "@/lib/supabase";
import { DM_PAGE, dmApi, loadDms } from "./api";

/**
 * One conversation, kept live: the newest page on open, older pages on demand, and new or deleted
 * messages pushed by Supabase Realtime (which applies the same two-people-only rule as a normal read).
 */
export function useDmThread(threadId: string | null) {
  const [messages, setMessages] = useState<DmMessage[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);

  useEffect(() => {
    if (!threadId) return;
    let live = true;
    loadDms(threadId).then(
      (page) => {
        if (!live) return;
        setMessages(page);
        setHasMore(page.length === DM_PAGE);
      },
      (e: unknown) => live && setError(e ?? new Error("load failed")),
    );
    const onMessage = (payload: { new: unknown }) => {
      const parsed = dmMessageSchema.safeParse(payload.new);
      if (parsed.success) setMessages((current) => mergeDms(current ?? [], [parsed.data]));
    };
    const filter = `thread_id=eq.${threadId}`;
    const channel = supabase
      .channel(`dm:${threadId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dm_messages", filter }, onMessage)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "dm_messages", filter }, onMessage)
      .subscribe();
    return () => {
      live = false;
      void supabase.removeChannel(channel);
    };
  }, [threadId]);

  const loadOlder = useCallback(async () => {
    if (!threadId || !messages || !hasMore || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await loadDms(threadId, messages[messages.length - 1]?.created_at);
      setMessages((current) => mergeDms(current ?? [], page));
      setHasMore(page.length === DM_PAGE);
    } catch {
      // Keep what is shown; scrolling up again retries.
    } finally {
      setLoadingOlder(false);
    }
  }, [threadId, messages, hasMore, loadingOlder]);

  /** Shows my own message at once (Realtime brings the same row a moment later). */
  const add = useCallback((m: DmMessage) => setMessages((current) => mergeDms(current ?? [], [m])), []);

  // Read up to the newest message on screen.
  const newest = messages?.[0]?.id;
  useEffect(() => {
    if (threadId && newest) void dmApi.markRead(threadId).then(refreshDmUnread, () => {});
  }, [threadId, newest]);

  return { messages, error, hasMore, loadingOlder, loadOlder, add };
}

// Unread direct messages, for the badge on the Social tab's messages button. Read from the server when
// the app comes to the front, every 30 seconds while it's open, and right after a conversation is read.
let unread = 0;
const listeners = new Set<() => void>();

export async function refreshDmUnread(): Promise<void> {
  const next = await dmApi.unread().catch(() => unread);
  if (next !== unread) {
    unread = next;
    listeners.forEach((l) => l());
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useDmUnread(): number {
  useEffect(() => {
    void refreshDmUnread();
    const timer = setInterval(() => void refreshDmUnread(), 30_000);
    const sub = AppState.addEventListener("change", (s) => s === "active" && void refreshDmUnread());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return useSyncExternalStore(subscribe, () => unread);
}
