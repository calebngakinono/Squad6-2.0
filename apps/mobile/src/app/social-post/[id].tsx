import { patchPost, SOCIAL_COMMENT_MAX, type SocialComment, type SocialPost } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { AccessibilityInfo, Alert, Keyboard, StyleSheet, View } from "react-native";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { MessageField } from "@/components/message-field";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { addComment, loadComments, loadPost, socialErrorMessage } from "@/features/social/api";
import { Comments } from "@/features/social/comments";
import { PostCard } from "@/features/social/post-card";
import { patchFeeds, useFeedPatches } from "@/features/social/use-feed";
import { isOffline, loadErrorMessage } from "@/lib/errors";
import { layout } from "@/theme/tokens";

type Page = { post: SocialPost | null; comments: SocialComment[] };

// One post with what people said to it, and a field to say something in the reach of a thumb. `to=comments` is for whoever tapped
// on the comments: it goes straight there, or to the field when nobody has said anything yet.
export default function PostScreen() {
  const { id, to } = useLocalSearchParams<{ id: string; to?: string }>();
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [show, setShow] = useState<"all" | "last" | null>(to === "comments" ? "all" : null);

  const load = useCallback(async () => {
    try {
      const [post, comments] = await Promise.all([loadPost(id), loadComments(id)]);
      setPage({ post, comments });
      setError(null);
      if (post) patchFeeds({ id, post });
    } catch (e) {
      setError(e);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // A like shows at once. Whoever deletes the post leaves the page, so until then it stays.
  useFeedPatches((patch) => setPage((p) => p && { ...p, post: p.post && (patchPost(p.post, patch) ?? p.post) }));

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await addComment(id, body);
      setText("");
      Keyboard.dismiss();
      setShow("last");
      await load();
      AccessibilityInfo.announceForAccessibility("Comment sent");
    } catch (e) {
      Alert.alert("Couldn’t comment", socialErrorMessage(e));
    } finally {
      setSending(false);
    }
  }

  const post = page?.post;
  return (
    <Screen
      header
      footer={
        post ? (
          <MessageField
            label="Comment"
            sendLabel="Send comment"
            placeholder="Add a comment"
            value={text}
            onChangeText={setText}
            maxLength={SOCIAL_COMMENT_MAX}
            onSend={() => void send()}
            sending={sending}
            autoFocus={to === "comments" && post.comment_count === 0}
          />
        ) : undefined
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Post" }} />
      {error ? <Notice tone={isOffline(error) ? "info" : "danger"} message={loadErrorMessage("this post", error)} action={{ label: "Try again", onPress: () => void load() }} /> : null}
      {!page && !error ? <Loading label="Loading post" /> : null}
      {post === null ? <EmptyState title="This post isn’t available" message="It was deleted, or you can’t see it." action={{ label: "Back", onPress: () => router.back() }} /> : null}
      {page && post ? (
        <>
          {/* From edge to edge, as in the feed. */}
          <View style={styles.post}>
            <PostCard post={post} full onDeleted={() => router.back()} />
          </View>
          <Comments comments={page.comments} author={post.author_id} show={show} onDeleted={() => (setShow(null), void load())} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  post: { marginHorizontal: -layout.gutter, marginTop: -layout.gutter },
});
