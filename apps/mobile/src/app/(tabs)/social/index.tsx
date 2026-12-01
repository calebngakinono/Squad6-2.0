import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Avatar } from "@/components/avatar";
import { Card } from "@/components/card";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { useSession } from "@/lib/session";
import { useAvatarPaths } from "@/features/photos/avatars";
import { loadSettings } from "@/features/settings/api";
import { FeedList } from "@/features/social/feed-list";
import { useFeed } from "@/features/social/use-feed";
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
  const forYou = useFeed({ kind: "foryou" });
  const nearby = useFeed({ kind: "city" }, cityOpened);
  const feed = tab === "foryou" ? forYou : nearby;

  useFocusEffect(
    useCallback(() => {
      loadSettings(userId).then((s) => setCity(s.city), () => setCity(null));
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
      <ComposePrompt userId={userId} />
    </>
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Social", headerRight: () => <NewPostButton /> }} />
      <FeedList
        key={tab}
        feed={feed}
        header={header}
        trendingIntro={
          <Card variant="sunken">
            <T variant="label">Follow people and squads you like</T>
            <T variant="small" tone="textMuted">
              Their posts show up here first. Tap anyone&apos;s name to see their profile and follow them.
            </T>
          </Card>
        }
        empty={
          tab === "city" && city === null ? (
            <EmptyState
              title="Set your city to see who's near you"
              message="Posts from people in your city show up here. We only ever use the city, never where you are."
              action={{ label: "Open Settings", onPress: () => router.push("/settings") }}
            />
          ) : (
            <EmptyState
              title={tab === "city" ? `Nobody in ${city ?? "your city"} has posted yet` : "The community is just getting started"}
              message="Share a workout, a photo or a short video. Every journey starts with a first post."
              action={{ label: "Write the first post", onPress: () => router.push("/social-new") }}
            />
          )
        }
      />
    </>
  );
}

/** "Share something…" with my avatar, at the top of the feed: the quickest way in. */
function ComposePrompt({ userId }: { userId: string }) {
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
      <Avatar name={null} path={path} size={36} tone="accent" />
      <T tone="textMuted" style={styles.promptText}>
        Share a win, a photo or a video
      </T>
      <Icon name="photo.on.rectangle" size={20} color={t.color.accentText} />
    </PressScale>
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
      <Icon name="square.and.pencil" size={20} color={t.color.accentText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  prompt: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch + 8, paddingHorizontal: space.md, borderRadius: radius.pill, borderCurve: "continuous" },
  promptText: { flex: 1 },
  headerButton: { minHeight: minTouch, minWidth: minTouch - 8, alignItems: "center", justifyContent: "center" },
});
