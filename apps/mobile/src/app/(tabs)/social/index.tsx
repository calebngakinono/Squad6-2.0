import { joinParts, spoken } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { useSession } from "@/lib/session";
import { minutesText } from "@/features/history/log";
import { useAvatarPaths } from "@/features/photos/avatars";
import { useMe } from "@/features/settings/me";
import { compose } from "@/features/social/compose";
import { FeedList } from "@/features/social/feed-list";
import { justFinished, useUnposted } from "@/features/social/unposted";
import { useFeed } from "@/features/social/use-feed";
import { useDmUnread } from "@/features/messages/use-dm";
import { ACTIVITY_SYMBOL } from "@/features/workout/activity-symbol";
import type { Activity } from "@/features/workout/machine";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, size, space } from "@/theme/tokens";

type Tab = "foryou" | "city";

// The Social tab. For you shows the posts of your squad and of the people and squads you follow first,
// then what's trending this week; Your city shows everyone posting from your city. Open to everyone,
// squad or not. The squad's chat stays private on the Squad tab.
export default function SocialScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const [tab, setTab] = useState<Tab>("foryou");
  // Your city loads the first time it's opened, not with the tab.
  const [cityOpened, setCityOpened] = useState(false);
  const me = useMe(userId);
  const forYou = useFeed({ kind: "foryou" });
  const nearby = useFeed({ kind: "city" }, cityOpened);
  const feed = tab === "foryou" ? forYou : nearby;

  const header = (
    <>
      <Segmented<Tab>
        label="Feed"
        options={[
          { value: "foryou", label: "For you" },
          { value: "city", label: "Your city" },
        ]}
        value={tab}
        onChange={(next) => {
          if (next === "city") setCityOpened(true);
          setTab(next);
        }}
      />
      <ComposePrompt userId={userId} name={me?.name ?? null} />
    </>
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Social", headerRight: () => <HeaderButtons /> }} />
      <FeedList
        aboveTabBar
        key={tab}
        feed={feed}
        header={header}
        toFollow={tab === "city"}
        trendingIntro={
          <T variant="small" tone="textMuted">
            Follow the athletes you like, and their posts come first here.
          </T>
        }
        empty={
          tab === "city" && me?.city === null ? (
            <EmptyState
              title="Set your city to see who’s near you"
              message="We only use your city, never where you are."
              action={{ label: "Open Settings", onPress: () => router.push("/settings") }}
            />
          ) : (
            <EmptyState
              title={tab === "city" ? `Nobody in ${me?.city ?? "your city"} has posted yet` : "The community is just getting started"}
              scene="no_posts"
              message="Share a workout, a photo or a video."
              action={{ label: "Write the first post", onPress: () => compose() }}
            />
          )
        }
      />
    </>
  );
}

/** The quickest way to a post, at the top of the feed. Right after a workout it asks for that one. */
function ComposePrompt({ userId, name }: { userId: string; name: string | null }) {
  const { color } = useTheme();
  const path = useAvatarPaths([userId])[userId] ?? null;
  const done = justFinished(useUnposted(), new Date());
  const what = done && joinParts(done.name, minutesText(Math.round(done.card.active_minutes)));
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={what ? `Share your workout, ${spoken(what)}` : "New post"}
      accessibilityHint={what ? "Opens a new post with it" : "Share a workout, a photo or a short video"}
      onPress={() => compose(done)}
      style={[styles.prompt, { backgroundColor: color.surface }]}
    >
      <Avatar name={name} path={path} size={size.avatar.small} tone="accent" />
      <View style={styles.promptText}>
        {what ? (
          <>
            <T variant="label">Share your workout</T>
            <T variant="caption" tone="textMuted" numberOfLines={1}>
              {what}
            </T>
          </>
        ) : (
          <T tone="textMuted">What did you train today?</T>
        )}
      </View>
      <Icon name={done ? ACTIVITY_SYMBOL[done.card.activity as Activity] ?? "timer" : "photo.on.rectangle"} size={size.icon.navigation} color={color.accentText} />
    </PressScale>
  );
}

/** My private messages, with how many are new, and a new post. */
function HeaderButtons() {
  const unread = useDmUnread();
  return (
    <View style={styles.headerButtons}>
      <IconButton icon="paperplane" label={unread > 0 ? `Messages, ${unread} unread` : "Messages"} unread={unread} onPress={() => router.push("/messages")} />
      <IconButton icon="square.and.pencil" label="New post" onPress={() => compose()} />
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch + 12, paddingLeft: space.inset, paddingRight: space.md, paddingVertical: space.sm, borderRadius: radius.pill, borderCurve: "continuous" },
  promptText: { flex: 1 },
  headerButtons: { flexDirection: "row", alignItems: "center" },
});
