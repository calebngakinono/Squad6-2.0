import { dmPreview, type DmInboxRow } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { loadErrorMessage } from "@/lib/errors";
import { loadInbox } from "@/features/messages/api";
import { refreshDmUnread } from "@/features/messages/use-dm";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, radius, space } from "@/theme/tokens";

/** "3:05 PM" today, "Tue" this week, "Nov 27" before that. */
function when(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (now.getTime() - d.getTime() < 6 * 86_400_000) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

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
  const t = useTheme();
  const name = row.other_name || "Squad Six athlete";
  const unread = row.unread > 0;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${dmPreview(row)}. ${when(row.last_at)}${unread ? `. ${row.unread} unread` : ""}`}
      onPress={() => router.push({ pathname: "/messages/[id]", params: { id: row.thread_id } })}
      style={styles.row}
    >
      <Avatar name={name} path={row.other_avatar} size={52} />
      <View style={styles.text}>
        <View style={styles.top}>
          <T variant={unread ? "headline" : "label"} numberOfLines={1} style={styles.name}>
            {name}
          </T>
          <T variant="caption" tone={unread ? "accent" : "textMuted"}>
            {when(row.last_at)}
          </T>
        </View>
        <View style={styles.top}>
          <T variant="small" tone={unread ? "text" : "textMuted"} numberOfLines={1} style={styles.name}>
            {dmPreview(row)}
          </T>
          {unread ? (
            <View style={[styles.badge, { backgroundColor: t.color.accent }]}>
              <T variant="caption" numeric style={{ color: t.color.onAccent }}>
                {row.unread > 99 ? "99+" : String(row.unread)}
              </T>
            </View>
          ) : null}
        </View>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  list: { padding: layout.gutter, gap: space.xs, flexGrow: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch + 20, paddingVertical: space.sm },
  text: { flex: 1, gap: 2 },
  top: { flexDirection: "row", alignItems: "center", gap: space.sm },
  name: { flex: 1 },
  badge: { minWidth: 22, height: 22, borderRadius: radius.pill, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
});
