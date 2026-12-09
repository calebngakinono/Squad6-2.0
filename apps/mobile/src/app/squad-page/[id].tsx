import type { SocialSquad } from "@squad-six/shared";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { loadErrorMessage } from "@/lib/errors";
import { compactNumber, formatPoints } from "@/features/standings/view";
import { loadSquadPage } from "@/features/social/api";
import { FeedList } from "@/features/social/feed-list";
import { FollowButton } from "@/features/social/follow-button";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { StatRow } from "@/features/social/stat-row";
import { useFeed } from "@/features/social/use-feed";
import { space } from "@/theme/tokens";

// A squad's public page: picture, name, city, what it's about, athletes, followers and season points, Follow, and
// what its members share with everyone. Never its chat or its squad-only posts (unless it's my squad).
export default function SquadPageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [squad, setSquad] = useState<SocialSquad | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const feed = useFeed({ kind: "squad", id });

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
    <View style={styles.head}>
      <SquadAvatar squadId={squad.id} name={squad.name} size={76} reportable={!squad.is_mine} />
      <View style={styles.text}>
        <T variant="title" accessibilityRole="header">
          {squad.name}
        </T>
        <T variant="small" tone="textMuted">
          {squad.city}
        </T>
        {squad.description ? <T>{squad.description}</T> : null}
      </View>
      <StatRow
        items={[
          { label: squad.members === 1 ? "Athlete" : "Athletes", value: `${squad.members}/6` },
          { label: squad.followers === 1 ? "Follower" : "Followers", value: compactNumber(squad.followers) },
          { label: "Season pts", value: compactNumber(squad.season_points), spoken: formatPoints(squad.season_points) },
        ]}
      />
      {squad.is_mine ? (
        <Button label="Open your squad" variant="secondary" onPress={() => router.navigate("/squad")} />
      ) : (
        <FollowButton
          kind="squad"
          id={squad.id}
          following={squad.i_follow}
          onChange={(now) => setSquad({ ...squad, i_follow: now, followers: Math.max(0, squad.followers + (now ? 1 : -1)) })}
        />
      )}
    </View>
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

const styles = StyleSheet.create({
  head: { gap: space.md },
  text: { gap: space.xxs },
});
