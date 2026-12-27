import { seasonOf } from "@squad-six/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Button } from "@/components/button";
import { CupStand } from "@/components/cup-stand";
import { Loading } from "@/components/loading";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Plaque, PLAQUE_FACE } from "@/components/plaque";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { SectionLink } from "@/components/section-link";
import { setOpened } from "@/features/achievements/opened";
import { BoardTitle } from "@/features/standings/board-title";
import { comingOf, comingWords, isBoardOf, linesOf, openWords, pointsOf, seasonsOf, titleWords, type HallSeason } from "@/features/standings/hall";
import { PastSeason } from "@/features/standings/past-season";
import { BoardRow, Mark } from "@/features/standings/rows";
import { useFinalBoards, useHall } from "@/features/standings/use-hall";
import { boardOf, nameOf, type Asked, type Entry } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { artworkFor } from "@/theme/prints";
import { layout, motion, palette, space } from "@/theme/tokens";

export default function HallOfFameScreen() {
  const { session } = useSession();
  return session ? <Hall key={session.user.id} userId={session.user.id} /> : null;
}

// The Hall of Fame: the latest champions with their cup in the season they won it in, then the seasons before, each with its print
// and its first three. Squads and athletes, in my city or my country. Titles are the server's: it gives them when a season's
// results become final, two weeks after its last day.
function Hall({ userId }: { userId: string }) {
  const link = useLocalSearchParams<{ board?: string; scope?: string }>();
  const [asked, pick] = useState<Asked>(link);
  const { top, closed, named, field, onWords, onPicture, onScroll } = usePictureHeader();
  const { data, today, refresh, refreshing } = useHall(userId);
  const squad = data?.home?.kind === "in-squad" ? data.home.squad.id : undefined;
  const chosen = data ? boardOf(asked, { squads: data.place, people: data.place, inSquad: !!squad }) : null;
  const places = chosen?.places.filter(({ value }) => value !== "squad") ?? [];
  const board = chosen?.board ?? (asked.board === "people" ? "people" : "squads");
  const squads = board === "squads";
  const scope = places.find(({ value }) => value === asked.scope)?.value ?? places[0]?.value ?? null;
  const area = data && scope ? boardOf({ board, scope }, { squads: data.place, people: data.place, inSquad: false }).area : null;
  const rows = data && scope ? data[scope === "country" ? "country" : "city"] : null;
  const seasons = seasonsOf(rows ?? [], board, [userId, squad]);
  const boards = useFinalBoards(board, scope, seasons);
  const [latest, ...earlier] = seasons;
  const coming = comingOf([...(data?.last ?? []), ...(data?.now ?? [])], "season");
  const champions = latest?.podium.filter((row) => row.rank === 1) ?? [];
  const nobody = data && !latest && (scope ? rows : !data.error) ? openWords(coming, { squads, area }) : null;

  // Whoever has seen a season's champions doesn't need Home to tell them.
  const seen = latest?.id;
  useEffect(() => {
    if (seen) setOpened(seen);
  }, [seen]);

  const cup = `${scope === "country" ? "national" : "city"}${squads ? "-squad" : ""}` as const;
  const open = (id: string) => router.push(squads ? { pathname: "/squad-page/[id]", params: { id } } : { pathname: "/athlete/[id]", params: { id } });
  const standings = (period: string) => openTab(`/standings?period=${period}&board=${board}${scope ? `&scope=${scope}` : ""}`);
  // Not where the standings would open another city's table.
  const table = (season: HallSeason) => {
    const final = boards?.[season.id];
    return !final || isBoardOf(season, final) ? () => standings(season.id) : undefined;
  };
  const onFinal = latest && table(latest);
  const next = coming && comingWords(coming);
  // A month of practice has no awards to show.
  const monthly = data?.now?.some(({ kind, titles }) => kind === "month" && titles);
  const onNext = () => standings(coming?.status === "closing" ? coming.id : "this_season");

  return (
    <Screen header="picture" onScroll={onScroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={palette.field.accent} progressViewOffset={top} />}>
      <PictureHeader closed={closed} field={field} title={named ? "Hall of Fame" : ""} />
      <View onLayout={onPicture} style={styles.wide}>
        <CupStand
          season={!data ? null : (latest?.id ?? coming?.id ?? seasonOf(today).id)}
          cup={latest || nobody ? { name: cup, metal: latest ? 1 : null } : null}
          header={top}
          onWords={onWords}
          waiting={<Loading label="Loading the Hall of Fame" fill />}
          words={
            <BoardTitle
              title="Hall of Fame"
              place={scope ? { value: scope, options: places, onChange: (to) => pick({ board, scope: to }) } : null}
              board={board}
              onBoard={(to) => pick({ ...asked, board: to })}
            />
          }
        >
          <View style={data && styles.winners}>
            {champions.map((row) => (
              <Champion key={row.subject_id} row={row} squads={squads} title={titleWords(seasons, row, squads)} onOpen={open} />
            ))}
            {latest && champions.length === 0 ? (
              <View>
                <T variant="sign">{latest.name}</T>
                <T tone="textSecondary">Its champion isn’t shown here.</T>
              </View>
            ) : null}
            {nobody ? (
              <View style={styles.open}>
                <T variant="sign">{nobody.title}</T>
                <T tone="textSecondary">{nobody.line}</T>
              </View>
            ) : null}
          </View>
        </CupStand>
      </View>

      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: () => void refresh() }} /> : null}
      {nobody && scope ? <Button label="See the standings" onPress={onNext} /> : null}
      {nobody && !scope ? <Button label="Set your city" onPress={() => router.push("/settings")} /> : null}

      {/* All at once, so nothing moves when my own place comes in. */}
      {latest && boards ? (
        <Animated.View key={`${board} ${scope}`} entering={FadeIn.duration(motion.duration.base)} style={styles.rest}>
          <View>
            {linesOf(latest, boards[latest.id])
              .filter((row) => !champions.includes(row))
              .map((row) => (
                <BoardRow key={row.subject_id} row={row} squads={squads} onOpen={open} />
              ))}
            {onFinal ? <SectionLink title="Final standings" value={latest.name} onPress={onFinal} /> : null}
            {next ? <SectionLink title={next.title} value={next.value ?? undefined} hint="Opens the standings" onPress={onNext} /> : null}
            {monthly ? <SectionLink title="Monthly awards" hint="Who won each month" onPress={() => router.push({ pathname: "/monthly-awards", params: { scope } })} /> : null}
          </View>
          {earlier.length > 0 ? (
            <View style={styles.earlier}>
              <SectionHeader title="Earlier champions" />
              {earlier.map((season) => (
                <PastSeason
                  key={season.id}
                  id={season.id}
                  name={season.name}
                  lines={linesOf(season, boards[season.id])}
                  artwork={artworkFor(`trophy:${squads ? "squad-" : ""}${scope === "country" ? "national" : "city"}-1`, season.id)}
                  squads={squads}
                  onOpen={open}
                  onSeason={table(season)}
                />
              ))}
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </Screen>
  );
}

/** Whoever won the latest season, under their cup. */
function Champion({ row, squads, title, onOpen }: { row: Entry; squads: boolean; title: string; onOpen: (id: string) => void }) {
  const labels = useNameMarkLabels([squads ? null : row.subject_id])[row.subject_id];
  return (
    <Plaque
      face={<Mark row={row} squads={squads} size={PLAQUE_FACE} />}
      name={nameOf(row, squads)}
      mine={row.is_me && (squads ? "your squad" : true)}
      marks={labels ? { labels, shown: <NameMarks userId={row.subject_id} size={18} /> } : null}
      line={title}
      points={row.points === null ? null : pointsOf(row.points)}
      onPress={() => onOpen(row.subject_id)}
    />
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -layout.gutter },
  winners: { gap: space.md, paddingHorizontal: layout.gutter, paddingBottom: space.md },
  open: { gap: space.sm },
  rest: { gap: layout.sectionGap },
  earlier: { gap: space.lg },
});
