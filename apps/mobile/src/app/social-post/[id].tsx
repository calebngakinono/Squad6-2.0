import { countLabel, SOCIAL_COMMENT_MAX, timeAgo, type SocialComment, type SocialPost } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { loadErrorMessage } from "@/lib/errors";
import { addComment, deleteComment, loadComments, loadPost, reportComment, socialErrorMessage } from "@/features/social/api";
import { confirm, PostCard } from "@/features/social/post-card";
import { patchFeeds } from "@/features/social/use-feed";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, space } from "@/theme/tokens";
import { CertifiedMark } from "@/components/certified-mark";
import { useCertified } from "@/features/photos/avatars";

// One post with its comments, and a comment box in thumb reach at the bottom.
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const [post, setPost] = useState<SocialPost | null | undefined>(undefined);
  const [comments, setComments] = useState<SocialComment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([loadPost(id), loadComments(id).catch(() => [])]);
      setPost(p);
      setComments(c);
      setError(null);
      if (p) patchFeeds({ id, post: p });
    } catch (e) {
      setError(loadErrorMessage("this post", e));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await addComment(id, body);
      setText("");
      await load();
    } catch (e) {
      Alert.alert("Couldn't comment", socialErrorMessage(e) ?? "Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  if (post === null) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Post" }} />
        <EmptyState title="This post isn't available" message="It was deleted, or you can't see it." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const footer = post ? (
    <View style={[styles.composer, { borderColor: t.color.borderStrong }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Add a comment"
        placeholderTextColor={t.color.textMuted}
        selectionColor={t.color.accent}
        multiline
        maxLength={SOCIAL_COMMENT_MAX}
        accessibilityLabel="Comment"
        style={[t.text("body"), styles.input, { color: t.color.text }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Send comment"
        accessibilityState={{ disabled: !text.trim() || sending }}
        disabled={!text.trim() || sending}
        onPress={() => void send()}
        style={[styles.send, { backgroundColor: text.trim() ? t.color.accent : t.color.surfaceSunken }]}
      >
        <Icon name="arrow.up" size={18} color={text.trim() ? t.color.onAccent : t.color.textMuted} />
      </Pressable>
    </View>
  ) : undefined;

  return (
    <Screen header footer={footer}>
      <Stack.Screen options={{ headerShown: true, title: "Post" }} />
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {post === undefined && !error && <Loading label="Loading post" />}
      {/* The post runs edge to edge, as in the feed. */}
      {post && (
        <View style={{ marginHorizontal: -layout.gutter, marginTop: -layout.gutter }}>
          <PostCard post={post} full onDeleted={() => router.back()} />
        </View>
      )}
      {comments && comments.length > 0 && (
        <T variant="heading" accessibilityRole="header">
          {countLabel(comments.length, "comment", "comments")}
        </T>
      )}
      {comments && comments.length === 0 && (
        <T tone="textMuted" align="center">
          No comments yet. Say something encouraging.
        </T>
      )}
      {comments?.map((c) => (
        <CommentRow key={c.id} comment={c} onChanged={() => void load()} />
      ))}
    </Screen>
  );
}

function CommentRow({ comment, onChanged }: { comment: SocialComment; onChanged: () => void }) {
  const t = useTheme();
  const name = comment.author_name || "Squad Six athlete";
  async function menu() {
    const choice = await chooseAction(name, [
      ...(comment.can_delete ? [{ label: "Delete comment", value: "delete" as const, destructive: true }] : []),
      ...(!comment.mine ? [{ label: "Report comment", value: "report" as const, destructive: true }] : []),
    ]);
    try {
      if (choice === "delete" && (await confirm("Delete this comment?", "It's removed for everyone.", "Delete"))) {
        await deleteComment(comment.id);
        onChanged();
      } else if (choice === "report" && (await confirm("Report this comment?", "Squad Six reviews reported comments.", "Report"))) {
        await reportComment(comment.id);
        Alert.alert("Thanks for reporting", "We'll take a look.");
      }
    } catch (e) {
      Alert.alert("Couldn't do that", socialErrorMessage(e) ?? "Check your connection and try again.");
    }
  }
  const certified = useCertified([comment.author_id])[comment.author_id] ?? false;
  return (
    <View style={[styles.comment, { borderBottomColor: t.color.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}'s profile`} onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: comment.author_id } })}>
        <Avatar name={name} path={comment.author_avatar} size={32} />
      </Pressable>
      <View style={styles.bubble}>
        <View style={styles.commentHead}>
          <T variant="heading" tone={comment.mine ? "accent" : "text"} style={[styles.commenter, styles.nameShrink]} numberOfLines={1}>
            {name}
          </T>
          {certified ? <CertifiedMark size={13} /> : null}
          <T variant="small" tone="textMuted">
            {timeAgo(comment.created_at, new Date())}
          </T>
        </View>
        <T>{comment.body}</T>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Comment options" hitSlop={8} onPress={() => void menu()} style={styles.more}>
        <Icon name="ellipsis" size={16} color={t.color.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: { flexDirection: "row", alignItems: "flex-end", gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.xs },
  input: { flex: 1, maxHeight: 120, paddingVertical: space.sm },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  comment: { flexDirection: "row", alignItems: "flex-start", gap: space.sm, paddingBottom: space.md, borderBottomWidth: StyleSheet.hairlineWidth },
  commentHead: { flexDirection: "row", alignItems: "center", gap: space.xs },
  nameShrink: { flexShrink: 1 },
  bubble: { flex: 1, gap: 2 },
  commenter: { fontSize: 16, lineHeight: 20 },
  more: { width: 32, minHeight: minTouch - 8, alignItems: "center", justifyContent: "center" },
});
