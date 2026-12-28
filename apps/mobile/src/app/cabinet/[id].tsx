import { awardPeriod, awardPlace, joinParts, spoken } from "@squad-six/shared";
import { router, useLocalSearchParams } from "expo-router";
import { RefreshControl, StyleSheet, View } from "react-native";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Mantel } from "@/components/mantel";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionLink } from "@/components/section-link";
import { knownCabinet, type CabinetOwner } from "@/features/achievements/api";
import { useIsNew } from "@/features/achievements/opened";
import { useWall } from "@/features/achievements/use-wall";
import { cupsOf, wallOf } from "@/features/achievements/wall";
import { WallSection } from "@/features/achievements/wall-section";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

export default function CabinetScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  const { session } = useSession();
  const of = kind === "squad" ? "squad" : "athlete";
  return session ? <TrophyCabinet key={`${of} ${id}`} kind={of} id={id} userId={session.user.id} /> : null;
}

// A trophy cabinet: the cups on their mantel, each in the season it was won in, and under it a wall with one place for everything
// that can be earned. My own and my squad's also show what is still missing. Somebody else's has only what they earned.
function TrophyCabinet({ kind, id, userId }: CabinetOwner & { userId: string }) {
  const { color } = useTheme();
  const { top, closed, named, field, onWords, onPicture, onScroll } = usePictureHeader();
  const isNew = useIsNew();
  const { data, refresh, refreshing } = useWall(kind, id, userId);
  // The page it was opened from has read most of it already.
  const cabinet = data?.cabinet ?? knownCabinet({ kind, id });
  const mine = data?.mine ?? (kind === "athlete" && id === userId);
  const me = mine && kind === "athlete";

  const seasons = cabinet ? cupsOf(cabinet) : [];
  const wall = data?.cabinet ? wallOf(data.cabinet, kind, mine ? { progress: data.progress, month: data.month } : null) : null;
  const count = cabinet?.earned.length ?? 0;
  const line = joinParts(me ? null : data?.name, count > 0 && `${count} earned`);
  const words = (
    <>
      <T variant="workoutTitle" accessibilityRole="header">
        Trophy cabinet
      </T>
      {line ? (
        <T variant="headline" numeric accessibilityLabel={spoken(line)}>
          {line}
        </T>
      ) : null}
    </>
  );
  const open = (award: string) => router.push({ pathname: "/achievement/[id]", params: { id: award, kind } });
  const retry = () => void refresh();
  return (
    <Screen header="picture" onScroll={onScroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={retry} tintColor={color.accentText} progressViewOffset={top} />}>
      <PictureHeader closed={closed} field={seasons.length > 0 && field} title={named ? "Trophy cabinet" : ""} />
      {seasons.length > 0 ? (
        <View onLayout={onPicture} style={styles.wide}>
          <Mantel
            seasons={seasons.map(({ season, cups }) => ({
              season,
              cups: cups.map(({ award, def, cup }) => {
                const waiting = mine && isNew(award);
                const won = [awardPlace(award), awardPeriod(award)].filter((line) => line !== null);
                return { id: award.id, cup, name: def.name, lines: waiting ? ["New"] : won, waiting, onPress: () => open(award.id) };
              }),
            }))}
            header={top}
            words={words}
            onWords={onWords}
          />
        </View>
      ) : (
        <View onLayout={onWords} style={{ marginTop: top + space.xs }}>
          {words}
        </View>
      )}
      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: retry }} /> : null}
      {data ? null : <Loading label="Loading trophy cabinet" />}
      {wall && mine && count === 0 ? <T tone="textSecondary">{`Every print gets its colors when ${me ? "you earn" : "your squad earns"} it.`}</T> : null}
      {wall?.map((section) => <WallSection key={section.title} {...section} of={kind} mine={mine} featured={data?.featured ?? null} />)}
      {wall && !mine && count === 0 ? <EmptyState title="Nothing here yet" message="It may be hidden by whoever earned it." /> : null}
      {wall ? <SectionLink title="Hall of Fame" onPress={() => router.push({ pathname: "/hall-of-fame", params: { board: kind === "squad" ? "squads" : "people" } })} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -layout.gutter },
});
