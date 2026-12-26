import type { SocialSquad } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { loadErrorMessage } from "@/lib/errors";
import { openTab } from "@/lib/tab-link";
import { compactNumber, formatPoints } from "@/features/standings/view";
import { loadSquadPage } from "@/features/social/api";
import { FeedList } from "@/features/social/feed-list";
import { FollowButton } from "@/features/social/follow-button";
import { SeasonFigure, SocialCounts } from "@/features/social/profile-stats";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { TrophyCabinet, useCabinet } from "@/features/achievements/cabinet";
import { CommitmentsSection } from "@/features/squads/commitments-card";
import { useFeed } from "@/features/social/use-feed";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

// A squad's public page: picture, name, city, what it's about, athletes, followers and season points, Follow, and
// what its members share with everyone. Never its chat or its squad-only posts (unless it's my squad).
export default function SquadPageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [squad, setSquad] = useState<SocialSquad | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const feed = useFeed({ kind: "squad", id });
  const cabinet = useCabinet({ kind: "squad", id });

  const load = useCallback(async () => {
    try {
      setSquad(await loadSquadPage(id));
      setError(null);
    } catch (e) {
      if ((e as Error)?.message === "squad_not_found") setSquad(null);
      else setError(loadErrorMessage("this squad", e));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (squad === null) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "" }} />
        <EmptyState title="This squad isn't available" action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const header = squad ? (
    <HeadField>
      <SquadAvatar squadId={squad.id} name={squad.name} size={76} reportable={!squad.is_mine} />
      <View style={styles.text}>
        <T variant="sign" accessibilityRole="header">
          {squad.name}
        </T>
        <T variant="label" tone="textMuted">
          {squad.city}
        </T>
        {squad.description ? <T>{squad.description}</T> : null}
      </View>
      <SeasonFigure points={formatPoints(squad.season_points)} spoken={formatPoints(squad.season_points)} label="points this season" />
      <SocialCounts
        items={[
          { label: "athletes", value: `${squad.members} of 6` },
          { label: squad.followers === 1 ? "follower" : "followers", value: compactNumber(squad.followers) },
        ]}
      />
      {squad.is_mine ? (
        <Button label="Open your squad" variant="secondary" onPress={() => openTab("/squad")} />
      ) : (
        <FollowButton
          kind="squad"
          id={squad.id}
          following={squad.i_follow}
          onChange={(now) => setSquad({ ...squad, i_follow: now, followers: Math.max(0, squad.followers + (now ? 1 : -1)) })}
        />
      )}
      {squad.is_mine ? null : <CommitmentsSection squadId={id} as="preview" />}
      <TrophyCabinet owner={{ kind: "squad", id }} {...cabinet} emptyText="Nothing yet. Squads earn achievements from the workouts their athletes finish as the squad." />
    </HeadField>
  ) : error ? (
    <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />
  ) : (
    <Loading label="Loading squad" />
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "" }} />
      <FeedList
        feed={feed}
        header={header}
        empty={<EmptyState title="No posts from this squad yet" message={squad?.is_mine ? "Be the first to share something." : "Follow them to see what they share."} />}
      />
    </>
  );
}

// The squad's header edge to edge, on the screen's own ground (the list's gutter is undone, then put back inside).
function HeadField({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={[styles.head, { backgroundColor: t.color.background }]}>{children}</View>;
}

const styles = StyleSheet.create({
  head: { gap: space.md, marginHorizontal: -layout.gutter, paddingHorizontal: layout.gutter, paddingVertical: space.lg },
  text: { gap: space.xxs },
});
