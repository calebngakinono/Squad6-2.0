import { joinParts, SOCIAL_POST_MAX } from "@squad-six/shared";
import { router, Stack, usePreventRemove } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Alert, Keyboard, StyleSheet, TextInput, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { Icon, type IconName } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { useKeepInView } from "@/components/in-sight";
import { NameMarks } from "@/components/name-marks";
import { Notice } from "@/components/notice";
import { Pick } from "@/components/pick";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { minutesText } from "@/features/history/log";
import { dayLabel } from "@/features/history/view";
import { useAvatarPaths } from "@/features/photos/avatars";
import { useMe } from "@/features/settings/me";
import { socialErrorMessage, type Visibility } from "@/features/social/api";
import { Attached } from "@/features/social/attached";
import { toPost, type Enclosed } from "@/features/social/compose";
import { isStatement } from "@/features/social/look";
import { pickPostPhoto, pickVideo } from "@/features/social/media";
import { send, wasStopped } from "@/features/social/send";
import { useUnposted } from "@/features/social/unposted";
import { showNewPost } from "@/features/social/use-feed";
import { loadSquadHome } from "@/features/squads/api";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { minTouch, size, space } from "@/theme/tokens";

/** So few letters before the end it says how many are left. */
const NEAR_THE_END = 200;

// Writing a post, and the page is the post: my head with who can see it, the picture from edge to edge, and the words where they
// will stand. Opened from Social, or with something of mine to share (features/social/compose.ts), whose card the server builds
// from the record. Nothing is shared until the person taps Post.
export default function NewPostScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const t = useTheme();
  const [{ what: handed, fixed }] = useState(toPost);
  const [enclosed, setEnclosed] = useState<Enclosed | null>(handed);
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("everyone");
  const [inSquad, setInSquad] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onItsWay = useRef<ReturnType<typeof send> | null>(null);
  const workouts = useUnposted();

  useEffect(() => {
    loadSquadHome(userId).then((h) => setInSquad(h.kind === "in-squad"), () => setInSquad(false));
  }, [userId]);

  const written = body.trim().length > 0;
  const started = written || (enclosed !== null && enclosed !== handed);
  const letGo = usePreventRemove(started || sending, ({ repeat }) => {
    if (sending) {
      Alert.alert("Stop sending?", "Your post isn’t out yet. What you made stays here.", [
        { text: "Keep sending", style: "cancel" },
        { text: "Stop", style: "destructive", onPress: () => onItsWay.current?.stop() },
      ]);
      return;
    }
    Alert.alert("Discard this post?", written ? "What you wrote isn’t saved anywhere." : undefined, [
      { text: "Keep editing", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          setBody("");
          setEnclosed(handed);
          repeat();
        },
      },
    ]);
  });

  // With something in it the whole post is to be seen, so the keyboard comes back only if nothing was chosen.
  async function enclose(pick: () => Promise<Enclosed | null>) {
    const writing = TextInput.State.currentlyFocusedInput();
    Keyboard.dismiss();
    setError(null);
    try {
      const picked = await pick();
      if (picked) setEnclosed(picked);
      else writing?.focus();
    } catch (e) {
      setError(socialErrorMessage(e, "That photo or video couldn’t be used. Try another one."));
    }
  }

  const pickWorkout = () =>
    chooseAction<Enclosed>(
      "Add a workout",
      workouts.map((workout) => ({ label: joinParts(workout.name, dayLabel(workout.card.local_date, new Date()), minutesText(Math.round(workout.card.active_minutes))), value: workout })),
    );

  async function post() {
    Keyboard.dismiss();
    setSending(true);
    setError(null);
    try {
      onItsWay.current = send(userId, { what: enclosed, body, visibility });
      const id = await onItsWay.current.id;
      haptic.success();
      letGo();
      showNewPost();
      // The feed shows what was written there. Something shared from its own page opens as the post it became.
      if (fixed) router.replace({ pathname: "/social-post/[id]", params: { id } });
      else router.back();
    } catch (e) {
      if (!wasStopped(e)) setError(socialErrorMessage(e));
      setSending(false);
    } finally {
      onItsWay.current = null;
    }
  }

  const tools: { icon: IconName; label: string; pick: () => Promise<Enclosed | null> }[] = [
    { icon: "photo.on.rectangle", label: "Add a photo", pick: () => pickPostPhoto("library") },
    { icon: "camera", label: "Take a photo", pick: () => pickPostPhoto("camera") },
    { icon: "video", label: "Add a video", pick: pickVideo },
    ...(workouts.length > 0 ? [{ icon: "strength" as const, label: "Add a workout", pick: pickWorkout }] : []),
  ];
  const publishing = <Button label="Post" busy={sending} disabled={!written && !enclosed} onPress={() => void post()} />;

  return (
    <Screen
      header
      contentStyle={styles.page}
      footer={
        <>
          {error ? <Notice message={error} tone="warning" /> : null}
          {sending && (enclosed?.kind === "video" || enclosed?.kind === "photo") ? (
            <T variant="small" tone="textSecondary" align="center" accessibilityLiveRegion="polite">
              {`Sending your ${enclosed.kind}. Keep Squad Six open.`}
            </T>
          ) : null}
          {fixed ? (
            publishing
          ) : (
            <View style={styles.bar}>
              {tools.map(({ icon, label, pick }) => (
                <IconButton key={label} label={label} disabled={sending} onPress={() => void enclose(pick)}>
                  <Icon name={icon} size={size.icon.navigation} color={sending ? t.color.disabled : t.color.accentText} />
                </IconButton>
              ))}
              <View style={styles.post}>{publishing}</View>
            </View>
          )}
        </>
      }
    >
      <Stack.Screen options={{ title: fixed && handed ? `Share this ${handed.kind}` : "New post" }} />
      <Head userId={userId} visibility={visibility} onChange={inSquad && !sending ? setVisibility : undefined} />
      {enclosed ? <Attached what={enclosed} onRemove={fixed || sending ? undefined : () => setEnclosed(null)} /> : null}
      <Words value={body} onChange={setBody} alone={!enclosed} editable={!sending} />
      {body.length > SOCIAL_POST_MAX - NEAR_THE_END ? (
        <T variant="caption" tone="textMuted" align="right" numeric>
          {`${SOCIAL_POST_MAX - body.length} left`}
        </T>
      ) : null}
      <Note what={enclosed} />
    </Screen>
  );
}

/** The words, in the size and the place they will have. */
function Words({ value, onChange, alone, editable }: { value: string; onChange: (value: string) => void; alone: boolean; editable: boolean }) {
  const t = useTheme();
  const keep = useKeepInView();
  const whole = useRef<ComponentRef<typeof View>>(null);
  return (
    <View ref={whole} onLayout={() => keep(whole.current)}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={alone ? "What did you train today? How did it feel?" : "Add a caption"}
        placeholderTextColor={t.color.textMuted}
        selectionColor={t.color.accent}
        cursorColor={t.color.accent}
        keyboardAppearance={t.mode === "light" ? "light" : "dark"}
        multiline
        scrollEnabled={false}
        autoFocus={alone}
        editable={editable}
        maxLength={SOCIAL_POST_MAX}
        accessibilityLabel="Post text"
        style={[t.text(alone && isStatement(value) ? "statement" : "body"), styles.words, alone && styles.alone, { color: t.color.text }]}
      />
    </View>
  );
}

const AUDIENCE = [
  { value: "everyone", label: "Everyone" },
  { value: "squad", label: "Only my squad" },
] as const;

/** Me, like at the top of the post, and under my name who can see it. Without a squad there is nothing to choose. */
function Head({ userId, visibility, onChange }: { userId: string; visibility: Visibility; onChange?: (value: Visibility) => void }) {
  const { color } = useTheme();
  const name = useMe(userId)?.name ?? null;
  const path = useAvatarPaths([userId])[userId] ?? null;
  const squad = visibility === "squad";
  const who = (
    <>
      {squad ? <Icon name="squad" size={size.icon.detail} color={onChange ? color.accentText : color.textMuted} /> : null}
      <T variant="label" tone={onChange ? "accent" : "textMuted"}>
        {squad ? "Only my squad" : "Everyone"}
      </T>
    </>
  );
  return (
    <View style={styles.head}>
      <Avatar name={name} path={path} size={size.avatar.member} tone="accent" />
      <View style={styles.me}>
        <View style={styles.name}>
          <T variant="headline" numberOfLines={1} style={styles.shrink}>
            {name ?? "You"}
          </T>
          <NameMarks userId={userId} />
        </View>
        {onChange ? (
          <Pick label="Who can see it" value={visibility} options={AUDIENCE} onChange={onChange} style={() => styles.audience}>
            {who}
            <Icon name="chevron.down" size={13} color={color.accentText} />
          </Pick>
        ) : (
          <View style={styles.audience}>{who}</View>
        )}
      </View>
    </View>
  );
}

/** What of it stays with me. */
function Note({ what }: { what: Enclosed | null }) {
  const text =
    what?.kind === "photo" || what?.kind === "video"
      ? `The place and other details in your ${what.kind} are removed before it is posted.`
      : what?.kind === "workout"
        ? what.card.sets
          ? "Others see how many exercises and sets there were. Which ones, your weights and your heart rate stay with you."
          : "Your route, heart rate and exact location stay with you."
        : null;
  return text ? (
    <T variant="small" tone="textMuted">
      {text}
    </T>
  ) : null;
}

const styles = StyleSheet.create({
  // The room between its parts is the post's own.
  page: { gap: space.inset },
  head: { flexDirection: "row", alignItems: "center", gap: space.inset },
  me: { flex: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: space.xs },
  shrink: { flexShrink: 1 },
  audience: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: size.leading },
  words: { padding: 0, minHeight: minTouch, textAlignVertical: "top" },
  // Nothing else is on the page: a tap anywhere near begins to write.
  alone: { minHeight: 160 },
  // The first sign begins where the page's margin is.
  bar: { flexDirection: "row", alignItems: "center", marginLeft: -(minTouch - size.icon.navigation) / 2 },
  post: { marginLeft: "auto", minWidth: 104 },
});
