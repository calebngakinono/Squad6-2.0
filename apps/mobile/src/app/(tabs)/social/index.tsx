import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/empty-state";
import { HERO_PHOTOS } from "@/theme/photos";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { useSession } from "@/lib/session";
import { useAvatarPaths } from "@/features/photos/avatars";
import { loadSettings } from "@/features/settings/api";
import { FeedList } from "@/features/social/feed-list";
import { useFeed } from "@/features/social/use-feed";
import { useDmUnread } from "@/features/messages/use-dm";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space, state } from "@/theme/tokens";

type Tab = "foryou" | "city";

// The Social tab: the community beyond your squad. For you shows posts from the people and squads you
// follow first, then what's trending this week; Your city shows everyone posting from your city. Open
// to everyone, squad or not. Squad chat stays private on the Squad tab.
export default function SocialScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const [tab, setTab] = useState<Tab>("foryou");
  // Your city loads the first time it's opened, not with the tab.
  const [cityOpened, setCityOpened] = useState(false);
  const [city, setCity] = useState<string | null | undefined>(undefined);
  const [myName, setMyName] = useState<string | null>(null);
  const forYou = useFeed({ kind: "foryou" });
  const nearby = useFeed({ kind: "city" }, cityOpened);
  const feed = tab === "foryou" ? forYou : nearby;

  useFocusEffect(
    useCallback(() => {
      loadSettings(userId).then(
        (s) => {
          setCity(s.city);
          setMyName(s.displayName || null);
        },
        () => setCity(null),
      );
    }, [userId]),
  );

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
      <ComposePrompt userId={userId} name={myName} />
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
        trendingIntro={
          <T variant="small" tone="textMuted">
            Follow athletes and squads you like: tap a name to follow, and their posts come first.
          </T>
        }
        empty={
          tab === "city" && city === null ? (
            <EmptyState
              title="Set your city to see who's near you"
              message="We only use your city, never where you are."
              action={{ label: "Open Settings", onPress: () => router.push("/settings") }}
            />
          ) : (
            <EmptyState
              title={tab === "city" ? `Nobody in ${city ?? "your city"} has posted yet` : "The community is just getting started"}
              image={HERO_PHOTOS.social}
              message="Share a workout, a photo or a video."
              action={{ label: "Write the first post", onPress: () => router.push("/social-new") }}
            />
          )
        }
      />
    </>
  );
}

/** "Share a win…" with my avatar, as a soft field at the top of the feed: the quickest way in. */
function ComposePrompt({ userId, name }: { userId: string; name: string | null }) {
  const t = useTheme();
  const path = useAvatarPaths([userId])[userId] ?? null;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel="New post"
      accessibilityHint="Share a workout, a photo or a short video"
      onPress={() => router.push("/social-new")}
      style={[styles.prompt, { backgroundColor: t.color.surface }]}
    >
      <Avatar name={name} path={path} size={36} tone="accent" />
      <T tone="textMuted" numberOfLines={1} style={styles.promptText}>
        Share a win, a photo or a video
      </T>
      <Icon name="photo.on.rectangle" size={22} color={t.color.accentText} />
    </PressScale>
  );
}

function HeaderButtons() {
  return (
    <View style={styles.headerButtons}>
      <MessagesButton />
      <NewPostButton />
    </View>
  );
}

/** Private messages, with a teal count of unread ones. */
function MessagesButton() {
  const t = useTheme();
  const unread = useDmUnread();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
      onPress={() => router.push("/messages")}
      hitSlop={space.sm}
      style={({ pressed }) => [styles.headerButton, pressed && { opacity: state.pressedOpacity }]}
    >
      <Icon name="paperplane" size={20} color={t.color.text} />
      {unread > 0 ? (
        <View style={[styles.unread, { backgroundColor: t.color.accent, borderColor: t.color.background }]}>
          <T variant="caption" numeric style={[styles.unreadText, { color: t.color.onAccent }]}>
            {unread > 9 ? "9+" : String(unread)}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

function NewPostButton() {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="New post"
      onPress={() => router.push("/social-new")}
      hitSlop={space.sm}
      style={({ pressed }) => [styles.headerButton, pressed && { opacity: state.pressedOpacity }]}
    >
      <Icon name="square.and.pencil" size={20} color={t.color.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  prompt: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch + 12, paddingHorizontal: space.sm, paddingRight: space.md, borderRadius: radius.pill },
  promptText: { flex: 1 },
  headerButtons: { flexDirection: "row", alignItems: "center", gap: space.xs },
  unread: { position: "absolute", top: 4, right: 0, minWidth: 18, height: 18, borderRadius: 9, borderWidth: 2, paddingHorizontal: 3, alignItems: "center", justifyContent: "center" },
  unreadText: { fontSize: 11, lineHeight: 13 },
  headerButton: { minHeight: minTouch, minWidth: minTouch - 8, alignItems: "center", justifyContent: "center" },
});
