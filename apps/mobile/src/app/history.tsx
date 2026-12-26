import { joinParts, monthOf, seasonOf } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, useWindowDimensions, View, type ListViewToken } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureStatusBar } from "@/components/picture-status-bar";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { Segmented } from "@/components/segmented";
import { countIn, earnedIn, logItems, type LogItem } from "@/features/history/log";
import { MonthHeading } from "@/features/history/month-heading";
import { SeasonOpening } from "@/features/history/season-opening";
import { useTrainingLog } from "@/features/history/use-log";
import { WorkoutRow } from "@/features/history/workout-row";
import { useUnitSystem } from "@/features/settings/units";
import { ExerciseLine } from "@/features/strength/exercise-line";
import { exerciseByName } from "@/features/strength/library";
import { gainLine, personalBests, recordsBySession, type PersonalBest } from "@/features/strength/records";
import { refreshLifts, useStrength } from "@/features/strength/store";
import { formatSeconds, fromKg, trim } from "@/features/strength/units";
import { useScoringStart } from "@/features/workout/use-scoring-start";
import { useSession } from "@/lib/session";
import { deviceToday } from "@/lib/today";
import { pictureHeader } from "@/theme/navigation";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, palette, size, space } from "@/theme/tokens";

type Row = LogItem | { kind: "heading"; key: string; title: string; subtitle?: string } | { kind: "best"; key: string; best: PersonalBest; last: boolean };

const NAV = 44;
/** The band an older season opens with. */
const BAND = 176;

const longDay = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
/** "Dec 23", and the year when it wasn't this one. */
const shortDay = (at: number) => {
  const d = new Date(at);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};

// Everything I have done: every finished workout, month by month and season by season, and the best I ever lifted. Each
// season opens with its own print and what it came to; the points are the server's.
export default function HistoryScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { session } = useSession();
  const { workouts: lifted, complete, loaded, unit } = useStrength(session!.user.id);
  const miles = useUnitSystem() === "us";
  const log = useTrainingLog();
  const [view, setView] = useState<"workouts" | "records">("workouts");
  const scoringFrom = useScoringStart();
  // Past the picture, the header stops being see-through and says how far back this is.
  const [past, setPast] = useState(false);
  const [when, setWhen] = useState<string | null>(null);
  const onViewable = useCallback(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    // The first one in sight is already behind the header.
    const row = (viewableItems[1] ?? viewableItems[0])?.item as Row | undefined;
    if (row?.kind === "month" || row?.kind === "season") setWhen(row.period.name);
    else if (row?.kind === "workout") setWhen(monthOf(row.workout.local_date).name);
  }, []);

  const today = deviceToday();
  const season = seasonOf(today);
  const tall = insets.top + Math.round(Math.max(size.artwork.minHeight, Math.min(height * 0.27, size.artwork.maxHeight)));
  const current = log.seasons?.[0];
  // An empty season says so in words, not in zeros.
  const opened = current && current.workouts.length > 0 ? current : null;
  const none = log.seasons?.every((s) => s.workouts.length === 0) ?? false;
  const byId = new Map(lifted.map((w) => [w.sessionId, w]));
  // Among only the latest workouts, an old best could pass for a new one: nothing is called new then.
  const records = complete ? recordsBySession(lifted) : null;

  const bests = view === "records" ? personalBests(lifted) : [];
  const began = new Date(`${season.startsOn}T00:00:00`).getTime();
  const fresh = complete ? bests.filter((b) => b.beaten && b.at >= began) : [];
  const older = bests.filter((b) => !fresh.includes(b));
  const group = (title: string, list: readonly PersonalBest[]): Row[] =>
    list.length === 0 ? [] : [{ kind: "heading", key: title, title }, ...list.map((best, i) => ({ kind: "best" as const, key: best.name, best, last: i === list.length - 1 }))];
  const rows: Row[] = view === "records" ? [...group("New this season", fresh), ...group(fresh.length > 0 ? "Your other bests" : "Your bests", older)] : logItems(log.seasons ?? [], scoringFrom ?? null);

  const gutter = { paddingLeft: insets.left + layout.gutter, paddingRight: insets.right + layout.gutter };

  function renderItem({ item }: { item: Row }) {
    switch (item.kind) {
      case "season":
        return (
          <View style={styles.season}>
            <SeasonOpening season={item.period} tall={BAND} workouts={item.workouts} points={item.points} />
          </View>
        );
      case "month":
        return (
          <View style={gutter}>
            <MonthHeading month={item.period} today={today} workouts={item.workouts} minutes={item.minutes} trained={item.days} />
          </View>
        );
      case "scoring":
        return (
          <View style={[gutter, styles.scoring]}>
            <T variant="small" tone="textMuted">
              {`Points began on ${longDay(item.from)}.`}
            </T>
          </View>
        );
      case "workout":
        return (
          <View style={gutter}>
            <WorkoutRow
              workout={item.workout}
              lifted={byId.get(item.workout.id)}
              bests={records?.get(item.workout.id)?.size}
              miles={miles}
              scoringFrom={scoringFrom}
              date={item.newDay ? "weekday" : null}
              divider={!item.last}
            />
          </View>
        );
      case "heading":
        return (
          <View style={[gutter, styles.heading]}>
            <SectionHeader title={item.title} subtitle={item.subtitle} />
          </View>
        );
      case "best":
        return (
          <View style={gutter}>
            <Best best={item.best} unit={unit} divider={!item.last} />
          </View>
        );
    }
  }

  return (
    <>
      <Stack.Screen options={{ ...pictureHeader(t, past), title: past ? (view === "records" ? "Records" : (when ?? "Training history")) : "Training history" }} />
      <PictureStatusBar past={past} />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderItem}
        style={{ backgroundColor: t.color.background }}
        contentContainerStyle={{ paddingBottom: insets.bottom + layout.gutter }}
        onScroll={(e) => setPast(e.nativeEvent.contentOffset.y > tall - insets.top - NAV)}
        scrollEventThrottle={32}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={viewability}
        onEndReached={view === "workouts" ? log.more : undefined}
        onEndReachedThreshold={1}
        refreshControl={<RefreshControl refreshing={log.refreshing} onRefresh={() => void Promise.all([log.refresh(), refreshLifts()])} tintColor={palette.field.accent} progressViewOffset={insets.top + NAV} />}
        ListHeaderComponent={
          <>
            <SeasonOpening season={season} tall={tall} header={insets.top + NAV} workouts={opened && countIn(opened)} points={opened && scoringFrom !== undefined ? earnedIn(opened, scoringFrom) : null} />
            <View style={[gutter, styles.top]}>
              {lifted.length > 0 ? (
                <Segmented
                  label="What to look back on"
                  options={[
                    { value: "workouts", label: "Workouts" },
                    { value: "records", label: "Records" },
                  ]}
                  value={view}
                  onChange={setView}
                />
              ) : null}
              {view === "records" ? (
                complete ? null : loaded ? (
                  <Notice tone="warning" message="Your older workouts haven't loaded, so an older best may be missing." action={{ label: "Try again", onPress: () => void refreshLifts() }} />
                ) : (
                  <Loading label="Loading your older workouts" />
                )
              ) : log.seasons === null ? (
                log.error ? (
                  <Notice message={log.error} action={{ label: "Try again", onPress: log.retry }} />
                ) : (
                  <Loading label="Loading your workouts" />
                )
              ) : none ? (
                <EmptyState
                  scene="no_workouts"
                  title="No workouts yet"
                  message="Finished workouts are kept here, with what you did and the points they earned."
                  action={{ label: "Open your training program", onPress: () => router.push("/strength") }}
                />
              ) : current?.workouts.length === 0 ? (
                <T tone="textMuted" style={styles.quiet}>
                  {`Nothing in ${season.name} yet. Your next workout opens it.`}
                </T>
              ) : null}
            </View>
          </>
        }
        ListFooterComponent={
          <View style={[gutter, styles.foot]}>
            {view === "records" ? (
              <T variant="small" tone="textMuted">
                From the sets you entered. Records never change your points.
              </T>
            ) : log.seasons === null || none ? null : log.error ? (
              <Notice message={log.error} action={{ label: "Try again", onPress: log.retry }} />
            ) : log.reading ? (
              <Loading label="Loading older workouts" />
            ) : log.done && log.first && log.seasons.length > 1 ? (
              <T variant="small" tone="textMuted" align="center">
                {`Your first workout was on ${longDay(`${log.first}T12:00:00`)}.`}
              </T>
            ) : null}
          </View>
        }
      />
    </>
  );
}

const viewability = { itemVisiblePercentThreshold: 1 };

/** The best set of one exercise. Opens the exercise. */
function Best({ best, unit, divider }: { best: PersonalBest; unit: "kg" | "lb"; divider: boolean }) {
  const { set, name } = best;
  const exercise = exerciseByName(name);
  const reps = `${set.reps ?? 0} ${set.reps === 1 ? "rep" : "reps"}`;
  const value = set.weightKg ? ([trim(fromKg(set.weightKg, unit)), unit] as const) : set.seconds !== null ? ([formatSeconds(set.seconds)] as const) : ([`${set.reps ?? 0}`, set.reps === 1 ? "rep" : "reps"] as const);
  return (
    <ExerciseLine
      name={exercise?.name ?? name}
      exercise={exercise}
      detail={joinParts(!!set.weightKg && reps, shortDay(best.at))}
      note={gainLine(best, unit) ?? undefined}
      best
      value={value}
      icon="chevron.right"
      hint="Opens this exercise"
      onPress={() => router.push({ pathname: "/exercise", params: exercise ? { id: exercise.id } : { name } })}
      divider={divider}
    />
  );
}

const styles = StyleSheet.create({
  top: { gap: space.md, paddingTop: space.sm },
  season: { marginTop: space.lg },
  scoring: { paddingVertical: space.md },
  heading: { paddingTop: space.lg, paddingBottom: space.xs },
  quiet: { paddingTop: space.md },
  foot: { paddingTop: space.lg, minHeight: minTouch },
});
