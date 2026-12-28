import { dmPreview, messageTime, type DmInboxRow } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { MessageRow } from "@/components/message-row";
import { Notice } from "@/components/notice";
import { loadErrorMessage } from "@/lib/errors";
import { loadInbox } from "@/features/messages/api";
import { refreshDmUnread } from "@/features/messages/use-dm";
import { useTheme } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";

// Messages: private conversations with people you follow who follow you back, newest first. Unread
// ones are bold with a teal count. Open from the Social tab.
export default function MessagesScreen() {
  const t = useTheme();
  const [rows, setRows] = useState<DmInboxRow[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await loadInbox());
      setError(null);
      void refreshDmUnread();
    } catch (e) {
      setError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Messages" }} />
      <FlatList
        data={rows ?? []}
        keyExtractor={(r) => r.thread_id}
        style={{ backgroundColor: t.color.background }}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListHeaderComponent={
          error ? (
            <Notice message={loadErrorMessage("your messages", error)} action={{ label: "Try again", onPress: () => void load() }} />
          ) : rows === null ? (
            <Loading label="Loading messages" />
          ) : undefined
        }
        ListEmptyComponent={
          rows ? (
            <EmptyState
              scene="no_messages"
              title="No messages yet"
              message="You can message anyone you follow who follows you back. Open their profile and tap Message."
            />
          ) : undefined
        }
        renderItem={({ item }) => <InboxRow row={item} />}
      />
    </>
  );
}

function InboxRow({ row }: { row: DmInboxRow }) {
  const name = row.other_name || "Squad Six athlete";
  return (
    <MessageRow
      picture={<Avatar name={name} path={row.other_avatar} size={size.avatar.member} />}
      title={name}
      preview={dmPreview(row)}
      when={messageTime(row.last_at, new Date())}
      unread={row.unread}
      onPress={() => router.push({ pathname: "/messages/[id]", params: { id: row.thread_id } })}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: layout.gutter, gap: space.xs, flexGrow: 1 },
});
