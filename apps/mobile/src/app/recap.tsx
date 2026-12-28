import { joinParts, seasonIdSchema } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeIn } from "react-native-reanimated";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Facts } from "@/components/facts";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, plainHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { SectionLink } from "@/components/section-link";
import { setOpened, useIsNew } from "@/features/achievements/opened";
import { cupsOf, earnedIn } from "@/features/achievements/wall";
import { WallSection } from "@/features/achievements/wall-section";
import { SQUAD_SIZE } from "@/features/goals/view";
import { heightsOf } from "@/features/recaps/range";
import { Months, SeasonRange } from "@/features/recaps/season-range";
import { openShareRecap } from "@/features/recaps/share";
import { useRecap } from "@/features/recaps/use-recap";
import { calendarOf, detailsOf, endOf, mainNumbers, placesOf, type Recap } from "@/features/recaps/view";
import { BoardTitle } from "@/features/standings/board-title";
import { formatPoints, statusOf } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { deviceToday } from "@/lib/today";
import { useOnce } from "@/lib/use-once";
import { metals, unlit } from "@/theme/print-files";
import { Field, useTheme } from "@/theme/theme";
import { layout, motion, palette, space } from "@/theme/tokens";

/** The land is 400 units across. So far under the words its mountains have their feet, and so far under those the months and the numbers stand. */
const WIDE = 400;
const FEET = 187;
const MONTHS = 63;
const NUMBERS = 94;
/** The sky begins this far over the land, behind the words, in points. What hangs into it does so beside them, in units. */
const SKY = 226;
const HANGING = -126;
/** The mountains and the sun come up. */
const RISE = 1500;

export default function RecapScreen() {
  const { session } = useSession();
  const { kind, season } = useLocalSearchParams<{ kind?: string; season?: string }>();
  return session ? (
    <SeasonRecap
      key={session.user.id}
      kind={kind === "squad" ? "squad" : "athlete"}
      userId={session.user.id}
      signedUp={session.user.created_at}
      asked={seasonIdSchema.safeParse(season).data ?? null}
    />
  ) : null;
}

// A season of mine or of my squad to look back on: its weeks as mountains in the season's own land, then its numbers, where it
// ended in the standings and what was earned in it. From here it goes out as a picture.
function SeasonRecap({ kind, userId, signedUp, asked }: { kind: Recap["kind"]; userId: string; signedUp: string; asked: string | null }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const { top, closed, named, field, onWords, onPicture, onScroll } = usePictureHeader();
  const { season, running, seasons, page, pick, refresh, refreshing } = useRecap(kind, userId, signedUp, asked);
  const isNew = useIsNew();
  const squads = kind === "squad";
  const k = width / WIDE;
  // Home says that a season of mine is over until it has been looked at.
  const seen = !squads && (page?.recap?.workouts ?? 0) > 0 ? endOf(season).id : null;
  useEffect(() => {
    if (seen) setOpened(seen);
  }, [seen]);

  if (page && !page.recap && !page.error) {
    return (
      <Screen header>
        <Stack.Screen options={{ ...plainHeader(t), title: "Season recap" }} />
        <EmptyState scene="no_squad" title="You’re not in a squad" message="Once you are in one, its season is here to look back on." action={{ label: "Find a squad", onPress: () => openTab("/squad") }} />
      </Screen>
    );
  }

  const recap = page?.recap ?? null;
  const some = recap && recap.workouts > 0 ? recap : null;
  const earned = page?.cabinet && some ? earnedIn(page.cabinet, season) : [];
  const cups = page?.cabinet && some ? (cupsOf(page.cabinet).find((of) => of.season === season.id)?.cups ?? []) : [];
  const places = some ? placesOf(some) : [];
  const calendar = calendarOf(season);
  const free = some?.kind === "squad" ? SQUAD_SIZE - some.members : 0;

  const share = () => {
    if (!some) return;
    // What still waits to be opened isn't given away on a picture.
    const open = earned.filter(({ awards: [award] }) => award.period_id && !isNew(award));
    openShareRecap({
      name: page?.owner?.name ?? null,
      of: { recap: some, ranked: !!page?.period?.ranked, titles: open.map(({ def, awards: [{ id }] }) => ({ id, name: def.name, artwork: def.artwork })) },
    });
  };

  return (
    <Screen
      header="picture"
      onScroll={onScroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={palette.field.accent} progressViewOffset={top} />}
      footer={
        some ? (
          <Button label="Share" icon="square.and.arrow.up" accessibilityHint="Choose what goes on its picture" onPress={share} />
        ) : recap && running && !squads ? (
          <Button label="Open your training program" onPress={() => router.push("/strength")} />
        ) : undefined
      }
    >
      <PictureHeader closed={closed} field={field} title={named ? season.name : ""} />
      <View onLayout={onPicture} style={styles.wide}>
        <Field>
          <View style={[styles.page, t.mode === "light" && styles.edge]}>
            <View onLayout={onWords} style={[styles.words, { marginTop: top + space.xs }]}>
              <BoardTitle
                title={season.name}
                status={squads ? joinParts(page?.owner?.name, running && "so far") : running ? "Your season so far" : "Your season"}
                period={seasons.length > 1 ? { value: season.id, options: seasons.map(({ id, name }) => ({ value: id, label: name })), onChange: pick } : undefined}
                place={null}
              />
            </View>
            <View style={{ height: (FEET + NUMBERS) * k }}>
              <Risen
                key={season.id}
                now={!!some}
                season={season.seasonType!}
                heights={heightsOf(some?.by_week ?? [])}
                all={calendar.weeks}
                width={width}
                feet={FEET * k}
                room={FEET * k}
                sky={SKY}
                hanging={HANGING * k}
                page={palette.field.background}
                cup={cups[0] ? { name: cups[0].cup.name, ink: isNew(cups[0].award) ? unlit : metals[cups[0].cup.metal] } : null}
              />
              <Months of={calendar.months} width={width} top={(FEET + MONTHS) * k} color={palette.field.textSecondary} />
            </View>
            <View style={styles.numbers}>
              {some ? (
                <Animated.View key={season.id} entering={FadeIn.duration(motion.duration.reveal)}>
                  <Facts facts={mainNumbers(some)} arrange="scoreboard" large />
                </Animated.View>
              ) : recap ? (
                <View style={styles.none}>
                  <T variant="sign">No workouts{running ? " yet" : ""}</T>
                  <T tone="textSecondary">
                    {running
                      ? `Every week ${squads ? "your squad trains" : "you train"} becomes a mountain here, as high as its workouts. It starts with the first one that counts.`
                      : `No workout of ${squads ? "your squad’s" : "yours"} counted for points in ${season.name}.`}
                  </T>
                </View>
              ) : page ? null : (
                <Loading label="Loading the season" line />
              )}
            </View>
          </View>
        </Field>
      </View>

      {page?.error ? <Notice message={page.error} tone={page.offline ? "info" : "danger"} action={{ label: "Try again", onPress: refresh }} /> : null}

      {some ? (
        <Animated.View key={season.id} entering={FadeIn.duration(motion.duration.reveal)} style={styles.rest}>
          <View style={styles.details}>
            <T tone="textSecondary">Every mountain is a week, as high as its workouts. The sun is behind the best one.</T>
            <View>
              {detailsOf(some).map(({ title, value, when }, i, all) => (
                <ListRow key={title} title={title} value={value} subtitle={when} divider={i < all.length - 1} />
              ))}
            </View>
          </View>
          {places.length > 0 ? (
            <View>
              <SectionHeader title="Standings" subtitle={(page?.period && statusOf(page.period)) ?? undefined} />
              {places.map(({ scope, name, rank, of }) => (
                <SectionLink
                  key={scope}
                  title={name}
                  value={`#${formatPoints(rank)} of ${formatPoints(of)}`}
                  hint="Opens these standings"
                  onPress={() => openTab(`/standings?period=${season.id}&board=${squads ? "squads" : "people"}&scope=${scope}`)}
                />
              ))}
            </View>
          ) : null}
          {earned.length > 0 ? <WallSection title={`Earned in ${season.name}`} places={earned} of={kind} mine featured={null} /> : null}
          {page?.mine && deviceToday(new Date(page.mine.since)) <= season.endsOn ? (
            <SectionLink title={`Your squad’s ${season.name}`} onPress={() => router.push({ pathname: "/recap", params: { kind: "squad", season: season.id } })} />
          ) : null}
          {free > 0 ? <SectionLink title="Invite athletes" value={`${free} ${free === 1 ? "place" : "places"} free`} onPress={() => router.push("/invite")} /> : null}
        </Animated.View>
      ) : null}
    </Screen>
  );
}

/** The season's range, which comes up once it has been read. */
function Risen({ now, ...range }: { now: boolean } & Omit<Parameters<typeof SeasonRange>[0], "up">) {
  const up = useOnce(0, RISE, { now, easing: Easing.linear });
  return <SeasonRange {...range} up={up} />;
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -layout.gutter },
  page: { backgroundColor: palette.field.background },
  // Only on a light page does it end somewhere.
  edge: { paddingBottom: space.lg },
  // Over the sky, which begins behind them.
  words: { zIndex: 1, paddingHorizontal: layout.gutter },
  // As tall as the numbers, so nothing moves when they come.
  numbers: { minHeight: 64, paddingHorizontal: layout.gutter },
  none: { gap: space.sm },
  rest: { gap: layout.sectionGap },
  details: { gap: space.sm },
});
