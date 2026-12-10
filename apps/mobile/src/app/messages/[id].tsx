import type { DmMessage, DmThreadInfo } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { loadErrorMessage } from "@/lib/errors";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { dmApi, dmErrorMessage, loadThreadInfo } from "@/features/messages/api";
import { useDmThread } from "@/features/messages/use-dm";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

const MAX = 2000;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toDateString();

// One private conversation. My messages sit right in teal; theirs left on the card colour. Newest at
// the bottom, by the thumb. When we no longer follow each other it stays readable, and the box says why
// it can't send.
export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const me = session!.user.id;
  const [info, setInfo] = useState<DmThreadInfo | null | undefined>(undefined);
  const thread = useDmThread(info ? id : null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadThreadInfo(id).then(setInfo, () => setInfo(null));
  }, [id]);

  const name = info?.other_name || "Squad Six athlete";

  async function send() {
    const body = draft.trim();
    if (!body || sending || !info) return;
    setSending(true);
    setError(null);
    try {
      thread.add(await dmApi.send(id, body));
      setDraft("");
      haptic.tap();
    } catch (e) {
      setError(dmErrorMessage(e));
      // Maybe one of us unfollowed meanwhile: show the box as it is now.
      loadThreadInfo(id).then(setInfo, () => {});
    } finally {
      setSending(false);
    }
  }

  async function actions(m: DmMessage) {
    if (m.deleted_at) return;
    const mine = m.sender_id === me;
    const choice = await chooseAction(
      "Message",
      mine ? [{ label: "Delete", value: "delete" as const, destructive: true }] : [{ label: "Report", value: "report" as const, destructive: true }],
    );
    try {
      if (choice === "delete") {
        await dmApi.remove(m.id);
        thread.add({ ...m, body: null, deleted_at: new Date().toISOString() });
      } else if (choice === "report") {
        await dmApi.report(m.id);
        Alert.alert("Thanks for reporting", "Squad Six will take a look. You can also block them from their profile.");
      }
    } catch (e) {
      Alert.alert("Couldn't do that", dmErrorMessage(e));
    }
  }

  const footer = info ? (
    info.can_send ? (
      <Composer draft={draft} setDraft={setDraft} sending={sending} onSend={() => void send()} name={name} />
    ) : (
      <T variant="small" tone="textMuted" align="center" style={styles.closed}>
        {`You can message ${name} again when you both follow each other.`}
      </T>
    )
  ) : undefined;

  return (
    <Screen header scroll={false} footer={footer} contentStyle={styles.content}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "",
          headerTitle: info
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${name}, profile`}
                  onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: info.other_id } })}
                  style={styles.title}
                >
                  <Avatar name={name} path={info.other_avatar} size={28} />
                  <T variant="label" numberOfLines={1}>
                    {name}
                  </T>
                </Pressable>
              )
            : undefined,
        }}
      />
      {info === undefined && <Loading label="Loading conversation" fill />}
      {info === null && <EmptyState title="This conversation isn't available" action={{ label: "Back", onPress: () => router.back() }} />}
      {error && <Notice message={error} />}
      {info && thread.error != null && <Notice message={loadErrorMessage("the conversation", thread.error)} />}
      {info && !thread.messages && thread.error == null && <Loading label="Loading messages" fill />}
      {info && thread.messages && thread.messages.length === 0 && (
        <EmptyState title={`Say hi to ${name}`} message="Only the two of you see this conversation." />
      )}
      {info && thread.messages && thread.messages.length > 0 && (
        <FlatList
          inverted
          data={thread.messages}
          keyExtractor={(m) => m.id}
          onEndReached={() => void thread.loadOlder()}
          onEndReachedThreshold={0.4}
          keyboardDismissMode="interactive"
          contentContainerStyle={styles.list}
          ListFooterComponent={thread.loadingOlder ? <Loading label="Loading earlier messages" /> : undefined}
          renderItem={({ item, index }) => {
            const older = thread.messages![index + 1];
            const newer = thread.messages![index - 1];
            return (
              <Bubble
                message={item}
                mine={item.sender_id === me}
                // A day line above the first message of each day; the time under the last of a run.
                dayBreak={!older || day(older.created_at) !== day(item.created_at)}
                lastOfRun={!newer || newer.sender_id !== item.sender_id}
                onLongPress={() => void actions(item)}
              />
            );
          }}
        />
      )}
    </Screen>
  );
}

function Bubble({ message: m, mine, dayBreak, lastOfRun, onLongPress }: { message: DmMessage; mine: boolean; dayBreak: boolean; lastOfRun: boolean; onLongPress: () => void }) {
  const t = useTheme();
  const deleted = !!m.deleted_at;
  return (
    <View style={[styles.row, lastOfRun && styles.rowLast]}>
      {dayBreak ? (
        <T variant="caption" tone="textMuted" align="center" style={styles.day}>
          {new Date(m.created_at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </T>
      ) : null}
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={300}
        accessible
        accessibilityLabel={`${mine ? "You" : "Them"}, ${time(m.created_at)}: ${deleted ? "message deleted" : m.body}`}
        accessibilityHint={deleted ? undefined : mine ? "Hold to delete" : "Hold to report"}
        style={[
          styles.bubble,
          mine ? styles.mine : styles.theirs,
          { backgroundColor: deleted ? "transparent" : mine ? t.color.accent : t.color.surface, borderColor: t.color.border },
          deleted && styles.deleted,
        ]}
      >
        {deleted ? (
          <T variant="small" tone="textMuted">
            Message deleted
          </T>
        ) : (
          <T selectable style={mine ? { color: t.color.onAccent } : undefined}>
            {m.body}
          </T>
        )}
      </Pressable>
      {lastOfRun ? (
        <T variant="caption" tone="textMuted" style={mine ? styles.timeMine : styles.time}>
          {time(m.created_at)}
        </T>
      ) : null}
    </View>
  );
}

function Composer({ draft, setDraft, sending, onSend, name }: { draft: string; setDraft: (s: string) => void; sending: boolean; onSend: () => void; name: string }) {
  const t = useTheme();
  const empty = draft.trim().length === 0;
  return (
    <View style={[styles.composer, { backgroundColor: t.color.surface }]}>
      <TextInput
        accessibilityLabel={`Message ${name}`}
        placeholder={`Message ${name}`}
        placeholderTextColor={t.color.textMuted}
        selectionColor={t.color.accent}
        cursorColor={t.color.accent}
        multiline
        maxLength={MAX}
        value={draft}
        onChangeText={setDraft}
        style={[t.text("body"), styles.input, { color: t.color.text }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send"
        accessibilityState={{ disabled: empty || sending }}
        disabled={empty || sending}
        onPress={onSend}
        style={({ pressed }) => [styles.send, { backgroundColor: t.color.accent, opacity: empty || sending ? 0.4 : pressed ? 0.8 : 1 }]}
      >
        <Icon name="arrow.up" size={18} color={t.color.onAccent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 0, paddingTop: 0 },
  list: { paddingHorizontal: space.md, paddingVertical: space.md },
  title: { flexDirection: "row", alignItems: "center", gap: space.sm, maxWidth: 240 },
  row: { marginTop: 2 },
  rowLast: { marginBottom: space.sm },
  day: { marginVertical: space.md },
  bubble: { maxWidth: "80%", paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: 20 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: 6 },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: 6 },
  deleted: { borderWidth: StyleSheet.hairlineWidth },
  time: { marginTop: 4, marginLeft: space.sm },
  timeMine: { marginTop: 4, marginRight: space.sm, alignSelf: "flex-end" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: space.sm, borderRadius: radius.sheet, padding: space.xs, paddingLeft: space.md },
  input: { flex: 1, maxHeight: 140, paddingTop: space.sm, paddingBottom: space.sm },
  send: { width: minTouch - 4, height: minTouch - 4, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  closed: { paddingVertical: space.sm },
});
