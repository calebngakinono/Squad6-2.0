import { countLabel, timeAgo, type SocialComment } from "@squad-six/shared";
import { router } from "expo-router";
import { useEffect, useEffectEvent, useRef, type ComponentRef } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { NameMarks } from "@/components/name-marks";
import { useReveal } from "@/components/in-sight";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { chooseAction } from "@/lib/action-sheet";
import { useKeyboard } from "@/lib/keyboard";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, size, space } from "@/theme/tokens";
import { deleteComment, reportComment, socialErrorMessage } from "./api";
import { confirm } from "./post-card";

type Props = {
  comments: readonly SocialComment[];
  /** Who wrote the post: their answers are marked. */
  author: string;
  /** Shows them: all of them for somebody who asked for the comments, the last one for somebody who just wrote it. */
  show: "all" | "last" | null;
  onDeleted: () => void;
};

// What people said to a post, the oldest first, like a conversation.
export function Comments({ comments, author, show, onDeleted }: Props) {
  const reveal = useReveal();
  const all = useRef<ComponentRef<typeof View>>(null);
  const last = useRef<ComponentRef<typeof View>>(null);
  const count = comments.length;
  const typing = useKeyboard().open;
  const goTo = useEffectEvent((what: "all" | "last") => reveal(what === "last" && count > 0 ? last.current : all.current, { opening: what === "all" }));
  // The page opens at the comments for whoever asked for them, and moves on to the one just written.
  useEffect(() => {
    if (show && count > 0) goTo(show);
  }, [show, count]);
  // Whoever writes sees what they answer, right above the field.
  useEffect(() => {
    if (typing) goTo("last");
  }, [typing]);
  return (
    <View ref={all} collapsable={false} style={styles.comments}>
      <SectionHeader title={count > 0 ? countLabel(count, "comment", "comments") : "No comments yet"} subtitle={count > 0 ? undefined : "Say something encouraging."} />
      {comments.map((c, i) => (
        <View key={c.id} ref={i === count - 1 ? last : undefined} collapsable={false}>
          <Comment comment={c} byAuthor={c.author_id === author} onDeleted={onDeleted} />
        </View>
      ))}
    </View>
  );
}

function Comment({ comment, byAuthor, onDeleted }: { comment: SocialComment; byAuthor: boolean; onDeleted: () => void }) {
  const t = useTheme();
  const name = comment.author_name || "Squad Six athlete";
  const openAuthor = () => router.push({ pathname: "/athlete/[id]", params: { id: comment.author_id } });
  async function menu() {
    const choice = await chooseAction(name, [
      ...(comment.can_delete ? [{ label: "Delete comment", value: "delete" as const, destructive: true }] : []),
      ...(!comment.mine ? [{ label: "Report comment", value: "report" as const, destructive: true }] : []),
    ]);
    try {
      if (choice === "delete" && (await confirm("Delete this comment?", "It’s removed for everyone.", "Delete"))) {
        await deleteComment(comment.id);
        onDeleted();
      } else if (choice === "report" && (await confirm("Report this comment?", "Squad Six reviews reported comments.", "Report"))) {
        await reportComment(comment.id);
        Alert.alert("Thanks for reporting", "We’ll take a look.");
      }
    } catch (e) {
      Alert.alert("Couldn’t do that", socialErrorMessage(e));
    }
  }
  return (
    <View style={styles.comment}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}, profile`} hitSlop={6} onPress={openAuthor}>
        <Avatar name={name} path={comment.author_avatar} size={size.avatar.small} tone={comment.mine ? "accent" : "raised"} />
      </Pressable>
      <View style={styles.said}>
        <View style={styles.who}>
          <T variant="label" tone={comment.mine ? "accent" : "text"} numberOfLines={1} style={styles.shrink} onPress={openAuthor} suppressHighlighting>
            {name}
          </T>
          <NameMarks userId={comment.author_id} size={13} />
          <T variant="caption" tone="textMuted">
            {byAuthor && !comment.mine ? `Author, ${timeAgo(comment.created_at, new Date())}` : timeAgo(comment.created_at, new Date())}
          </T>
        </View>
        <T>{comment.body}</T>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Options for ${name}’s comment`}
        onPress={() => void menu()}
        style={({ pressed }) => [styles.menu, pressed && { backgroundColor: t.color.surfacePressed }]}
      >
        <Icon name="ellipsis" size={size.icon.detail} color={t.color.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  comments: { gap: space.md },
  comment: { flexDirection: "row", alignItems: "flex-start", gap: space.inset },
  said: { flex: 1, gap: space.xxs },
  who: { flexDirection: "row", alignItems: "center", gap: space.xs },
  shrink: { flexShrink: 1 },
  // As wide as a finger, and no taller than the line it belongs to.
  menu: { width: minTouch, height: minTouch, marginTop: -space.inset, marginRight: -space.md, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
