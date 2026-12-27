import type { SocialProfile } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Icon } from "@/components/icon";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { loadErrorMessage } from "@/lib/errors";
import { reportProfilePhoto } from "@/features/photos/api";
import { compactNumber, formatPoints } from "@/features/standings/view";
import { SeasonFigure, SocialCounts } from "@/features/social/profile-stats";
import { blockUser, loadProfile, socialErrorMessage, unblockUser } from "@/features/social/api";
import { compose } from "@/features/social/compose";
import { FeedList } from "@/features/social/feed-list";
import { FollowButton } from "@/features/social/follow-button";
import { MessageButton } from "@/features/messages/message-button";
import { confirm } from "@/features/social/post-card";
import { patchFeeds, refreshFeeds, useFeed } from "@/features/social/use-feed";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, space } from "@/theme/tokens";
import { AthleteTitle } from "@/components/athlete-title";
import { TrophyCabinet, useCabinet } from "@/features/achievements/cabinet";

// Someone's public profile: picture, name, city, their squad (only if they appear in the rankings),
// posts, followers and following, Follow, and their posts. From here: block, unblock, report the picture.
export default function AthleteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [profile, setProfile] = useState<SocialProfile | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const feed = useFeed({ kind: "author", id });

  const load = useCallback(async () => {
    try {
      setProfile(await loadProfile(id));
      setError(null);
    } catch (e) {
      if (socialErrorMessage(e) && (e as Error).message === "profile_not_found") setProfile(null);
      else setError(loadErrorMessage("this profile", e));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (profile === null) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "" }} />
        <EmptyState title="This profile isn't available" action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const name = profile?.display_name || "Squad Six athlete";
  const header = profile ? (
    <ProfileHead profile={profile} name={name} onChange={(p) => setProfile({ ...profile, ...p })} />
  ) : error ? (
    <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />
  ) : (
    <Loading label="Loading profile" />
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "",
          headerRight: profile && !profile.is_me ? () => <MoreButton profile={profile} name={name} onChange={() => void load()} /> : undefined,
        }}
      />
      {profile?.i_blocked ? (
        <Screen header>
          {header}
          <EmptyState
            title={`You blocked ${name}`}
            message="You don't see each other's posts, comments or profiles."
            action={{
              label: "Unblock",
              onPress: async () => {
                await unblockUser(id);
                refreshFeeds();
                void load();
              },
            }}
          />
        </Screen>
      ) : (
        <FeedList
          feed={feed}
          header={header}
          empty={
            <EmptyState
              title={profile?.is_me ? "You haven't posted yet" : `${name} hasn't posted yet`}
              message={profile?.is_me ? "Share a workout or a photo from the Social tab." : undefined}
              action={profile?.is_me ? { label: "Write a post", onPress: () => compose() } : undefined}
            />
          }
        />
      )}
    </>
  );
}

function ProfileHead({ profile, name, onChange }: { profile: SocialProfile; name: string; onChange: (p: Partial<SocialProfile>) => void }) {
  const joined = new Date(profile.joined_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return (
    <HeadField>
      <View style={styles.identity}>
        <Avatar name={name} path={profile.avatar_path} size={84} tone="accent" />
        <View style={styles.identityText}>
          <T variant="sign" accessibilityRole="header" numberOfLines={2}>
            {name}
          </T>
          <AthleteTitle userId={profile.id} />
          <T variant="label" tone="textMuted">
            {[profile.city, `Joined ${joined}`].filter(Boolean).join(" · ")}
          </T>
        </View>
      </View>
      {profile.squad_id && profile.squad_name ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Squad: ${profile.squad_name}`}
          onPress={() => router.push({ pathname: "/squad-page/[id]", params: { id: profile.squad_id! } })}
          style={styles.squad}
        >
          <Badge label={profile.squad_name} tone="accent" />
        </Pressable>
      ) : null}
      {/* Only when they appear in the rankings (or it's me): the server sends null otherwise. */}
      {profile.season_points != null ? (
        <SeasonFigure points={formatPoints(profile.season_points)} spoken={formatPoints(profile.season_points)} label="points this season" />
      ) : null}
      <SocialCounts
        items={[
          { label: profile.posts === 1 ? "post" : "posts", value: compactNumber(profile.posts) },
          { label: profile.followers === 1 ? "follower" : "followers", value: compactNumber(profile.followers), onPress: () => router.push({ pathname: "/follow-list", params: { id: profile.id, which: "followers", name } }) },
          { label: "following", value: compactNumber(profile.following), onPress: () => router.push({ pathname: "/follow-list", params: { id: profile.id, which: "following", name } }) },
        ]}
      />
      {profile.is_me ? (
        <Button label="Edit profile" variant="secondary" onPress={() => router.push("/profile")} />
      ) : (
        <View style={styles.actions}>
          <View style={styles.action}>
            <FollowButton
              kind="person"
              id={profile.id}
              following={profile.i_follow}
              onChange={(now) => onChange({ i_follow: now, followers: Math.max(0, profile.followers + (now ? 1 : -1)) })}
            />
          </View>
          {/* Only when we follow each other: the server decides. */}
          <MessageSlot userId={profile.id} following={profile.i_follow} />
        </View>
      )}
      <AthleteCabinet userId={profile.id} name={name} mine={profile.is_me} />
    </HeadField>
  );
}

// Someone who hides their achievements shows nothing here, the same as someone with none yet.
function AthleteCabinet({ userId, name, mine }: { userId: string; name: string; mine: boolean }) {
  const cabinet = useCabinet({ kind: "athlete", id: userId });
  return <TrophyCabinet owner={{ kind: "athlete", id: userId }} mine={mine} {...cabinet} emptyText={mine ? "Nothing yet. Your first workout that counts earns your first." : `Nothing to show for ${name}.`} />;
}

function MessageSlot({ userId, following }: { userId: string; following: boolean }) {
  return (
    <View style={styles.actionMessage}>
      <MessageButton userId={userId} following={following} />
    </View>
  );
}

// The profile's header edge to edge, on the screen's own ground (the list's gutter is undone, then put back inside).
function HeadField({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={[styles.head, { backgroundColor: t.color.background }]}>{children}</View>;
}

function MoreButton({ profile, name, onChange }: { profile: SocialProfile; name: string; onChange: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`More options for ${name}`}
      hitSlop={space.sm}
      style={styles.headerButton}
      onPress={async () => {
        const choice = await chooseAction(name, [
          ...(profile.avatar_path ? [{ label: "Report profile picture", value: "photo" as const, destructive: true }] : []),
          { label: `Block ${name}`, value: "block" as const, destructive: true },
        ]);
        try {
          if (choice === "photo" && profile.avatar_path && (await confirm("Report this picture?", "Squad Six reviews reported pictures.", "Report"))) {
            await reportProfilePhoto(profile.avatar_path);
            Alert.alert("Thanks for reporting", "We'll take a look.");
          } else if (choice === "block" && (await confirm(`Block ${name}?`, "You won't see each other's posts, comments or profiles. You can unblock them here or in Settings.", "Block"))) {
            await blockUser(profile.id);
            patchFeeds({ id: "", removeAuthor: profile.id });
            onChange();
          }
        } catch (e) {
          Alert.alert("Couldn't do that", socialErrorMessage(e) ?? "Check your connection and try again.");
        }
      }}
    >
      <Icon name="ellipsis.circle" size={22} color={t.color.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.md, marginHorizontal: -layout.gutter, paddingHorizontal: layout.gutter, paddingVertical: space.lg },
  identity: { flexDirection: "row", alignItems: "center", gap: space.md },
  identityText: { flex: 1, gap: space.xxs },
  squad: { alignSelf: "flex-start", minHeight: minTouch - 16, justifyContent: "center" },
  actions: { flexDirection: "row", gap: space.sm },
  action: { flex: 1 },
  actionMessage: { flexShrink: 0 },
  headerButton: { minHeight: minTouch, minWidth: minTouch - 8, alignItems: "center", justifyContent: "center" },
});
