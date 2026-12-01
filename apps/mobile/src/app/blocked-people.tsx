import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { loadErrorMessage } from "@/lib/errors";
import { loadBlocked, socialErrorMessage, unblockUser, type BlockedPerson } from "@/features/social/api";
import { refreshFeeds } from "@/features/social/use-feed";

// People I blocked in Social (Settings). Unblocking lets us see each other's posts again; it doesn't
// restore follows.
export default function BlockedPeopleScreen() {
  const [rows, setRows] = useState<BlockedPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await loadBlocked());
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("blocked people", e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Blocked people" }} />
      <T tone="textMuted">People you block can&apos;t see your posts or profile, and you won&apos;t see theirs.</T>
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {rows === null && !error && <Loading label="Loading blocked people" />}
      {rows?.length === 0 && <EmptyState title="You haven't blocked anyone" action={{ label: "Back", onPress: () => router.back() }} />}
      {rows && rows.length > 0 && (
        <ListGroup>
          {rows.map((r, i) => (
            <ListRow
              key={r.id}
              leading={<Avatar name={r.display_name} path={r.avatar_path} size={36} />}
              title={r.display_name || "Squad Six athlete"}
              divider={i < rows.length - 1}
              trailing={
                <Button
                  label="Unblock"
                  variant="ghost"
                  accessibilityLabel={`Unblock ${r.display_name ?? "this person"}`}
                  onPress={async () => {
                    try {
                      await unblockUser(r.id);
                      refreshFeeds();
                      void load();
                    } catch (e) {
                      Alert.alert("Couldn't unblock", socialErrorMessage(e) ?? "Check your connection and try again.");
                    }
                  }}
                />
              }
            />
          ))}
        </ListGroup>
      )}
    </Screen>
  );
}
