import { CHAT_MAX_LENGTH, groupReactions, REACTIONS, type ChatMessage, type Reaction, type ReactionCount } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActionSheetIOS, Alert, FlatList, Image, Modal, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "@/components/avatar";
import { NameMarks } from "@/components/name-marks";
import { Icon } from "@/components/icon";
import { choosePhoto, deleteMyChatPhoto, photoErrorMessage, sendChatPhoto } from "@/features/photos/api";
import { useAvatarPaths, usePhotoUrl } from "@/features/photos/avatars";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { loadErrorMessage } from "@/lib/errors";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { chatApi, chatErrorMessage } from "@/features/chat/api";
import { useSquadChat } from "@/features/chat/use-squad-chat";
import { activityLabel } from "@/features/history/view";
import { loadSquadHome, type MySquad } from "@/features/squads/api";
import { formatPoints } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { borderWidth, layout, minTouch, radius, size, space } from "@/theme/tokens";

const time = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

// The squad's private chat: text, reactions and shared workouts. Opens over the tabs so the keyboard
// has the whole screen. Newest at the bottom, by the thumb.
export default function ChatScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const [squad, setSquad] = useState<MySquad | null | undefined>(undefined);
  const chat = useSquadChat(squad?.id ?? null);
  const [draft, setDraft] = useState("");
  // A photo picked to send with the next message (a local file until it is sent).
  const [photo, setPhoto] = useState<string | null>(null);
  // The photo open full screen.
  const [viewing, setViewing] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSquadHome(userId).then(
      (h) => setSquad(h.kind === "in-squad" ? h.squad : null),
      () => setSquad(null),
    );
  }, [userId]);

  const names = new Map(squad?.members.map((m) => [m.userId, m.name ?? "Teammate"]) ?? []);
  const avatars = useAvatarPaths(squad?.members.map((m) => m.userId) ?? []);
  const isCaptain = squad?.myRole === "captain";
  const grouped = groupReactions(chat.reactions, userId);

  async function send() {
    const body = draft.trim();
    if ((!body && !photo) || sending || !squad) return;
    setSending(true);
    setError(null);
    try {
      if (photo) await sendChatPhoto(userId, squad.id, photo, body);
      else await chatApi.send(body);
      setDraft("");
      setPhoto(null);
    } catch (e) {
      setError(photoErrorMessage(e) ?? chatErrorMessage(e));
    } finally {
      setSending(false);
    }
  }

  async function attach() {
    const picked = await choosePhoto({ title: "Send a photo" });
    if (picked && picked !== "remove") setPhoto(picked);
  }

  async function run(fn: () => Promise<void>) {
    setError(null);
    try {
      await fn();
      await chat.refreshReactions();
    } catch (e) {
      setError(chatErrorMessage(e));
    }
  }

  function actionsFor(m: ChatMessage) {
    const mine = m.user_id === userId;
    const items: { label: string; destructive?: boolean; onPress: () => void }[] = [
      ...REACTIONS.map((r) => ({ label: `${r.glyph} ${r.label}`, onPress: () => void run(() => chatApi.react(m.id, r.value)) })),
    ];
    if (mine || isCaptain) {
      items.push({
        label: "Delete",
        destructive: true,
        onPress: () =>
          Alert.alert("Delete this message?", mine ? "It's removed for everyone in the squad." : "As captain you can remove it for everyone.", [
            { text: "Cancel", style: "cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: () =>
                void run(async () => {
                  await chatApi.remove(m.id);
                  // Nobody can read the photo once its message is deleted; the sender's phone also deletes the file.
                  if (mine && m.photo_path) deleteMyChatPhoto(m.photo_path);
                }),
            },
          ]),
      });
    }
    if (!mine) {
      items.push({
        label: "Report",
        onPress: () =>
          Alert.alert("Report this message?", "Squad Six reviews reported messages. The sender isn't told who reported it.", [
            { text: "Cancel", style: "cancel" },
            { text: "Report", style: "destructive", onPress: () => void run(() => chatApi.report(m.id)) },
          ]),
      });
    }
    return items;
  }

  function openActions(m: ChatMessage) {
    if (m.deleted_at) return;
    const items = actionsFor(m);
    if (Platform.OS === "ios") {
      const destructive = items.findIndex((i) => i.destructive);
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...items.map((i) => i.label), "Cancel"], cancelButtonIndex: items.length, destructiveButtonIndex: destructive >= 0 ? destructive : undefined },
        (i) => items[i]?.onPress(),
      );
    } else {
      Alert.alert("Message", undefined, [...items.map((i) => ({ text: i.label, onPress: i.onPress })), { text: "Cancel", style: "cancel" }]);
    }
  }

  const footer = squad ? (
    <Composer
      draft={draft}
      setDraft={setDraft}
      photo={photo}
      onAttach={() => void attach()}
      onRemovePhoto={() => setPhoto(null)}
      sending={sending}
      onSend={() => void send()}
    />
  ) : undefined;

  return (
    <Screen header scroll={false} footer={footer} contentStyle={styles.content}>
      <Stack.Screen options={{ headerShown: true, title: squad?.name ?? "Squad chat" }} />
      {squad === undefined && <Loading label="Loading chat" fill />}
      {squad === null && (
        <EmptyState
          title="No squad chat yet"
          message="Join or start a squad to talk with your teammates."
          action={{ label: "Back", onPress: () => router.back() }}
        />
      )}
      {error && <Notice message={error} />}
      {squad && chat.error != null && <Notice message={loadErrorMessage("the chat", chat.error)} />}
      {squad && !chat.messages && chat.error == null && <Loading label="Loading messages" fill />}
      {squad && chat.messages && chat.messages.length === 0 && (
        <EmptyState title="Say hi to your squad" message="Only your squad sees these messages." />
      )}
      {squad && chat.messages && chat.messages.length > 0 && (
        <FlatList
          inverted
          data={chat.messages}
          keyExtractor={(m) => m.id}
          onEndReached={() => void chat.loadOlder()}
          onEndReachedThreshold={0.4}
          keyboardDismissMode="interactive"
          contentContainerStyle={styles.list}
          ListFooterComponent={chat.loadingOlder ? <Loading label="Loading earlier messages" /> : undefined}
          renderItem={({ item, index }) => {
            const older = chat.messages![index + 1];
            return (
              <MessageView
                message={item}
                mine={item.user_id === userId}
                name={names.get(item.user_id) ?? "Former member"}
                avatarPath={avatars[item.user_id] ?? null}
                onOpenPhoto={setViewing}
                showName={!older || older.user_id !== item.user_id}
                reactions={grouped.get(item.id) ?? []}
                onReact={(r) => void run(() => chatApi.react(item.id, r))}
                onLongPress={() => openActions(item)}
                actions={item.deleted_at ? [] : actionsFor(item)}
              />
            );
          }}
        />
      )}
      <PhotoViewer path={viewing} onClose={() => setViewing(null)} />
    </Screen>
  );
}

type ComposerProps = {
  draft: string;
  setDraft: (s: string) => void;
  photo: string | null;
  onAttach: () => void;
  onRemovePhoto: () => void;
  sending: boolean;
  onSend: () => void;
};

function Composer({ draft, setDraft, photo, onAttach, onRemovePhoto, sending, onSend }: ComposerProps) {
  const t = useTheme();
  const empty = draft.trim().length === 0 && !photo;
  return (
    <View style={styles.composerWrap}>
      {photo ? (
        <View style={styles.attached}>
          <Image source={{ uri: photo }} style={[styles.attachedImage, { backgroundColor: t.color.surface }]} accessibilityLabel="Photo to send" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove photo"
            onPress={onRemovePhoto}
            hitSlop={space.sm}
            style={[styles.attachedRemove, { backgroundColor: t.color.surfaceRaised, borderColor: t.color.background }]}
          >
            <Icon name="xmark" size={11} color={t.color.text} />
          </Pressable>
        </View>
      ) : null}
    <View style={styles.composer}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={photo ? "Change photo" : "Add a photo"}
        onPress={onAttach}
        disabled={sending}
        style={({ pressed }) => [styles.attach, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface, borderColor: t.color.borderStrong }]}
      >
        <Icon name="photo.on.rectangle" size={20} color={t.color.text} />
      </Pressable>
      <TextInput
        accessibilityLabel={photo ? "Caption" : "Message"}
        placeholder={photo ? "Add a caption" : "Message your squad"}
        placeholderTextColor={t.color.textMuted}
        selectionColor={t.color.accent}
        cursorColor={t.color.accent}
        multiline
        maxLength={CHAT_MAX_LENGTH}
        value={draft}
        onChangeText={setDraft}
        style={[
          t.text("body"),
          styles.input,
          { color: t.color.text, backgroundColor: t.color.surface, borderColor: t.color.borderStrong },
        ]}
      />
      <View style={styles.send}>
        <Button label="Send" onPress={onSend} busy={sending} disabled={empty} />
      </View>
    </View>
    </View>
  );
}

/** A chat photo inside its bubble, at its own shape (from the size the server stored), up to 240pt wide. */
function ChatPhoto({ path, width, height, onOpen }: { path: string; width: number; height: number; onOpen: () => void }) {
  const t = useTheme();
  const url = usePhotoUrl("squad-photos", path);
  const w = Math.min(240, width);
  const h = Math.min(320, Math.round((w * height) / width));
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel="Photo. Opens full screen" onPress={onOpen}>
      <View style={[styles.photo, { width: w, height: h, backgroundColor: t.color.surfaceRaised }]}>
        {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </View>
    </Pressable>
  );
}

/** A photo full screen on black, with a close button in thumb reach at the top. Swipe down to close. */
function PhotoViewer({ path, onClose }: { path: string | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const url = usePhotoUrl("squad-photos", path);
  return (
    <Modal visible={!!path} animationType="fade" presentationStyle="overFullScreen" transparent onRequestClose={onClose}>
      <View style={styles.viewer}>
        {url ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="contain" accessibilityLabel="Photo" /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close photo"
          onPress={onClose}
          hitSlop={space.sm}
          style={[styles.viewerClose, { top: insets.top + space.sm }]}
        >
          <Icon name="xmark" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </Modal>
  );
}

type MessageProps = {
  message: ChatMessage;
  mine: boolean;
  name: string;
  avatarPath: string | null;
  onOpenPhoto: (path: string) => void;
  showName: boolean;
  reactions: ReactionCount[];
  onReact: (r: Reaction) => void;
  onLongPress: () => void;
  actions: { label: string; onPress: () => void }[];
};

function MessageView({ message: m, mine, name, avatarPath, onOpenPhoto, showName, reactions, onReact, onLongPress, actions }: MessageProps) {
  const t = useTheme();
  const who = mine ? "You" : name;
  const share = m.kind === "workout" && !m.deleted_at ? m.workout : null;
  const photo = m.kind === "photo" && !m.deleted_at && m.photo_path && m.photo_width && m.photo_height
    ? { path: m.photo_path, width: m.photo_width, height: m.photo_height }
    : null;
  const spoken = m.deleted_at
    ? `${who}, message deleted`
    : [
        who,
        time(m.created_at),
        share &&
          `shared a workout, ${activityLabel(share.activity, share.name)}, ${share.active_minutes} minutes, ${
            share.outcome === "counted" ? `${formatPoints(share.points)} points` : share.outcome === "unverified" ? "unverified" : "not scored"
          }`,
        photo && "sent a photo",
        m.body,
      ]
        .filter(Boolean)
        .join(", ");

  return (
    <View style={[styles.row, mine && styles.rowMine]}>
      {/* Who is speaking, in condensed caps at the start of a run of messages: mine is "You" in the you colour. */}
      {showName ? (
        <View style={styles.sender}>
          {mine ? null : <Avatar name={name} path={avatarPath} size={24} />}
          <T variant="heading" tone={mine ? "accent" : "textMuted"} style={styles.senderName} numberOfLines={1}>
            {mine ? "You" : name}
          </T>
          <NameMarks userId={m.user_id} size={13} />
        </View>
      ) : null}
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={300}
        accessible
        accessibilityLabel={spoken}
        accessibilityHint={actions.length ? "Actions: react, delete or report" : undefined}
        accessibilityActions={actions.map((a) => ({ name: a.label, label: a.label }))}
        onAccessibilityAction={(e) => actions.find((a) => a.label === e.nativeEvent.actionName)?.onPress()}
        style={[
          styles.bubble,
          photo && styles.bubblePhoto,
          // Text first: teammates' words sit straight on the ground; only mine get a tinted block.
          mine ? { backgroundColor: t.color.accentSoft } : styles.bubbleTheirs,
        ]}
      >
        {m.deleted_at ? (
          <T tone="textMuted">Message deleted</T>
        ) : (
          <>
            {share && (
              <View style={[styles.share, m.body ? { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth } : null]}>
                <T variant="label">{`${activityLabel(share.activity, share.name)} ∙ ${share.active_minutes} min`}</T>
                {share.outcome === "counted" ? (
                  <View style={styles.points}>
                    <T variant="headline" tone="text" numeric>{`${formatPoints(share.points)} pts`}</T>
                    <T variant="caption" tone="textMuted">
                      Squad Six scoring
                    </T>
                  </View>
                ) : (
                  <T variant="small" tone="textMuted">
                    {share.outcome === "unverified" ? "Unverified: counts for their week, not for points" : "Not scored yet"}
                  </T>
                )}
              </View>
            )}
            {photo && <ChatPhoto {...photo} onOpen={() => onOpenPhoto(photo.path)} />}
            {m.body ? <T selectable style={photo ? styles.caption : undefined}>{m.body}</T> : null}
          </>
        )}
      </Pressable>
      <View style={[styles.meta, mine && styles.metaMine]}>
        {reactions.map((r) => {
          const def = REACTIONS.find((d) => d.value === r.reaction)!;
          return (
            <Pressable
              key={r.reaction}
              accessibilityRole="button"
              accessibilityLabel={`${def.label}, ${r.count}${r.mine ? ", including you" : ""}`}
              accessibilityState={{ selected: r.mine }}
              onPress={() => onReact(r.reaction)}
              hitSlop={(minTouch - size.controlCompact) / 2}
              style={[
                styles.reaction,
                { borderColor: r.mine ? t.color.accent : t.color.border, backgroundColor: r.mine ? t.color.accentSoft : "transparent" },
              ]}
            >
              <T variant="caption">{`${def.glyph} ${r.count}`}</T>
            </Pressable>
          );
        })}
        <T variant="caption" tone="textMuted">
          {time(m.created_at)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingLeft: 0, paddingRight: 0, paddingTop: 0, gap: 0 },
  list: { paddingHorizontal: layout.gutter, paddingVertical: space.md, gap: space.lg },
  row: { alignItems: "flex-start", gap: space.xs, maxWidth: "100%" },
  rowMine: { alignItems: "flex-end" },
  bubble: {
    maxWidth: "86%",
    borderRadius: radius.field,
    borderCurve: "continuous",
    paddingHorizontal: space.md,
    paddingVertical: space.sm + space.xs,
    gap: space.sm,
  },
  bubbleTheirs: { paddingHorizontal: 0, paddingVertical: 0 },
  senderName: { fontSize: 16, lineHeight: 20, flexShrink: 1 },
  share: { gap: space.xs, paddingBottom: space.sm },
  points: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  meta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.sm },
  metaMine: { justifyContent: "flex-end" },
  reaction: {
    minHeight: size.controlCompact,
    justifyContent: "center",
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: borderWidth.thin,
  },
  composerWrap: { gap: space.sm },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: space.sm },
  attach: {
    width: size.control,
    height: size.control,
    borderRadius: radius.pill,
    borderWidth: borderWidth.thin,
    alignItems: "center",
    justifyContent: "center",
  },
  attached: { alignSelf: "flex-start" },
  attachedImage: { width: 72, height: 72, borderRadius: radius.field, borderCurve: "continuous" },
  attachedRemove: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  sender: { flexDirection: "row", alignItems: "center", gap: space.sm },
  bubblePhoto: { padding: space.xs, paddingHorizontal: space.xs, paddingVertical: space.xs },
  photo: { borderRadius: radius.field - space.xs, borderCurve: "continuous", overflow: "hidden" },
  caption: { paddingHorizontal: space.sm, paddingBottom: space.xs },
  viewer: { flex: 1, backgroundColor: "#000000" },
  viewerClose: {
    position: "absolute",
    right: space.md,
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    minHeight: size.control,
    maxHeight: 140,
    borderRadius: radius.field,
    borderCurve: "continuous",
    borderWidth: borderWidth.thin,
    paddingHorizontal: space.md,
    paddingTop: space.sm + space.xs,
    paddingBottom: space.sm + space.xs,
  },
  send: { minWidth: 88 },
});
