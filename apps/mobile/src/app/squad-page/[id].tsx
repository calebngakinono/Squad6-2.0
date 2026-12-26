import { hasCommitments, type SocialSquad } from "@squad-six/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Ruled } from "@/components/ruled";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextLink } from "@/components/text-link";
import { TrophyCabinet } from "@/features/achievements/cabinet";
import { reportSquadPhoto } from "@/features/photos/api";
import { useSquadPhotoPaths } from "@/features/photos/avatars";
import { offerPhotoReport } from "@/features/photos/report";
import { FeedList } from "@/features/social/feed-list";
import { FollowButton } from "@/features/social/follow-button";
import { useFeed } from "@/features/social/use-feed";
import { squadApi } from "@/features/squads/api";
import { SquadAgreesOn } from "@/features/squads/commitments";
import { DoorWords } from "@/features/squads/door-words";
import { lampsOutside } from "@/features/squads/invite";
import { doorOf, doorWords, whoIsIn, type Standing } from "@/features/squads/joining";
import { usePublicPage } from "@/features/squads/public-page";
import { SquadTop } from "@/features/squads/squad-top";
import { useSquadAction, type Act } from "@/features/squads/use-squad";
import { compactNumber, formatPoints } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { currentSeason } from "@/lib/today";
import { useArrived } from "@/lib/use-arrived";
import { Field, useTheme } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";

export default function SquadPageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  return <SquadPage key={id} id={id} userId={session!.user.id} />;
}

// A squad the way everybody else sees it: all its lanterns, what it says about itself, how its season goes, what it has won, what
// it agrees on, and what its athletes share with everyone. Never its chat, its squad-only posts or who has trained today.
function SquadPage({ id, userId }: { id: string; userId: string }) {
  const { top, closed, named, onWords, onScroll } = usePictureHeader();
  const { data: read, today, refresh, refreshing } = usePublicPage(id, userId);
  const arrived = useArrived();
  const data = arrived ? read : null;
  const { busy, act } = useSquadAction(() => refresh(false));
  const feed = useFeed({ kind: "squad", id });
  const photo = useSquadPhotoPaths([id])[id];

  const gone = data?.squad === "gone";
  const squad = data?.squad && data.squad !== "gone" ? data.squad : null;
  const standing = data?.standing ?? null;
  const asked = !!standing?.request && !squad?.is_mine;
  const words = squad
    ? { title: squad.name, line: whoIsIn(squad.members), place: squad.city }
    : gone
      ? { title: "Nobody’s here", line: "The last athlete has left this squad, or the link is an old one." }
      : { title: data ? "Squad" : null, line: null };

  const again = async () => {
    await Promise.all([refresh(), feed.refresh()]);
  };
  const report = photo && squad && !squad.is_mine ? () => offerPhotoReport(`${squad.name} squad photo`, () => reportSquadPhoto(photo)) : null;

  return (
    <>
      <PictureHeader
        closed={closed}
        title={named ? (words.title ?? "") : ""}
        headerRight={
          report
            ? () => (
                <Field on={!closed}>
                  <IconButton icon="ellipsis" label="Report the squad’s photo" onPress={report} />
                </Field>
              )
            : undefined
        }
      />
      <FeedList
        feed={{ ...feed, refreshing: feed.refreshing || refreshing, refresh: again }}
        picture={{ top, onScroll }}
        waiting={!squad}
        header={
          <>
            <SquadTop
              {...words}
              squad={squad}
              lamps={squad ? lampsOutside(squad.members, asked ? "asked" : "open") : gone ? lampsOutside(0, "open") : null}
              today={today}
              header={top}
              onWords={onWords}
            />
            {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: () => void again() }} /> : null}
            {arrived && !data ? <Loading line label="Loading this squad" /> : null}
            {gone ? <Button label="Back" variant="secondary" onPress={() => router.back()} /> : null}
            {squad ? (
              <>
                <Meet key={squad.is_mine ? "mine" : "theirs"} squad={squad} standing={standing} busy={busy} act={act} />
                <Ruled>
                  <Season points={squad.season_points} />
                </Ruled>
                {data?.cabinet?.earned.length ? (
                  <Ruled>
                    <TrophyCabinet owner={{ kind: "squad", id }} mine={squad.is_mine} cabinet={data.cabinet} />
                  </Ruled>
                ) : null}
                {data?.agreed && hasCommitments(data.agreed.commitments, data.agreed.rules) ? (
                  <Ruled>
                    <SquadAgreesOn agreed={data.agreed} />
                  </Ruled>
                ) : null}
                <Ruled>
                  <SectionHeader title="Posts" />
                </Ruled>
              </>
            ) : null}
          </>
        }
        empty={
          <T tone="textMuted">
            {squad?.is_mine
              ? "Nothing yet. What you and your teammates share with everyone shows up here."
              : "Nothing yet. Follow them, and what they share with everyone comes up in your feed."}
          </T>
        }
      />
    </>
  );
}

type MeetProps = { squad: SocialSquad; standing: Standing | null; busy: boolean; act: Act };

/** What they say about themselves, and what I can do: follow them, see where my request is, or use their invite code. */
function Meet({ squad, standing, busy, act }: MeetProps) {
  // What I just tapped, until the page has been read again.
  const [tapped, setTapped] = useState<{ on: SocialSquad; follow: boolean } | null>(null);
  const following = tapped?.on === squad ? tapped.follow : squad.i_follow;
  const followers = squad.followers + Number(following) - Number(squad.i_follow);
  const large = useWindowDimensions().fontScale > layout.largeText;
  const door = squad.is_mine ? "mine" : standing ? doorOf({ squad, ...standing }) : null;
  return (
    <View style={styles.meet}>
      {squad.description ? <T tone="textSecondary">{squad.description}</T> : null}
      {door === "mine" ? <T tone="textSecondary">This is how everybody else sees your squad.</T> : null}
      {door === "asked" && standing ? (
        <View>
          <DoorWords {...doorWords(door, { squad, ...standing })} />
          <TextLink label="Cancel request" disabled={busy} onPress={() => void act(() => squadApi.cancelRequest(standing.request!))} />
        </View>
      ) : null}
      <View style={[styles.follow, large && styles.under]}>
        <View style={large ? undefined : styles.button}>
          {squad.is_mine ? (
            <Button label="Open your squad" variant="secondary" onPress={() => openTab("/squad")} />
          ) : (
            <FollowButton kind="squad" id={squad.id} following={following} onChange={(follow) => setTapped({ on: squad, follow })} />
          )}
        </View>
        <View style={[styles.followers, large && styles.across]} accessible accessibilityLabel={`${formatPoints(followers)} ${followers === 1 ? "follower" : "followers"}`}>
          <T variant="metric" numeric>
            {compactNumber(followers)}
          </T>
          <T variant="caption" tone="textMuted">
            {followers === 1 ? "follower" : "followers"}
          </T>
        </View>
      </View>
      {door === "open" ? <TextLink lead="Have they invited you?" label="Use their code" onPress={() => router.push("/join")} /> : null}
    </View>
  );
}

/** The squad's points this season, from the server's ledger. */
function Season({ points }: { points: number }) {
  const { color } = useTheme();
  const value = points === 0 ? "No points yet" : `${formatPoints(points)} ${points === 1 ? "point" : "points"}`;
  return (
    <View style={styles.season} accessible accessibilityLabel={`${currentSeason().name}, ${value}`}>
      <Icon name="cup" size={size.icon.action} color={color.info} />
      <T variant="heading" style={styles.name}>
        {currentSeason().name}
      </T>
      <T variant="label" tone={points === 0 ? "textMuted" : "text"} numeric>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  meet: { gap: space.md },
  follow: { flexDirection: "row", alignItems: "center", gap: space.md },
  under: { flexDirection: "column", alignItems: "stretch" },
  button: { flex: 1 },
  followers: { minWidth: 72, alignItems: "center" },
  across: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  season: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: space.sm, paddingTop: space.sm },
  name: { flexGrow: 1 },
});
