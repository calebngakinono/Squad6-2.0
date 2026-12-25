import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { SheetClose } from "@/components/sheet-close";
import { splitUnit, Stat } from "@/components/stat";
import { TextLink } from "@/components/text-link";
import { chooseExercise, openHowTo, type Target } from "@/features/strength/actions";
import { MusclePicture } from "@/features/strength/athlete/athlete";
import { CLOSE_UP, worksLine } from "@/features/strength/athlete/worked";
import { useDraft } from "@/features/strength/draft";
import { ExerciseHero } from "@/features/strength/exercise-hero";
import { ExerciseLine } from "@/features/strength/exercise-line";
import { formGuide } from "@/features/strength/form";
import { cleared } from "@/features/strength/ladder";
import { LadderView } from "@/features/strength/ladder-view";
import { alternativesFor, exerciseById, exerciseByName, FAMILY_LABEL, needsLine, type Exercise } from "@/features/strength/library";
import { setsLine } from "@/features/strength/lines";
import { ProgressChart } from "@/features/strength/progress-chart";
import { bestsFrom, progressSeries, sessionsOf } from "@/features/strength/records";
import { goalOf } from "@/features/strength/setup";
import { newId, useStrength } from "@/features/strength/store";
import { buildItem, customItem, historyKey, roleFor } from "@/features/strength/templates";
import { formatSeconds, formatWeight } from "@/features/strength/units";
import { VIDEO_LICENSE, videoFor, wgerPage } from "@/features/strength/videos";
import { currentPlan } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, space, type } from "@/theme/tokens";

/** The list says in words what the chart shows, so both cover the same workouts. */
const SESSIONS = 8;
/** Of those, how many are listed before "Show all". */
const FIRST = 3;
const SIMILAR = 4;

const day = (at: number) => new Date(at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

type Params = { id?: string; name?: string; target?: string; swap?: string; always?: string; many?: string };

// One exercise, over the workout or list it was opened from: what it looks like and trains, how to do it, what this
// person has done with it, and what else there is. With `target` it can go into that plan: added, or in place of `swap`,
// which may be this same exercise, and then what is similar to it can take its place.
export default function ExerciseScreen() {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const params = useLocalSearchParams<Params>();
  const exercise = exerciseById(params.id) ?? (params.name ? exerciseByName(params.name) : undefined);
  const name = exercise?.name ?? params.name?.trim() ?? "Exercise";
  const target: Target | null = params.target === "live" || params.target === "draft" ? params.target : null;
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const draft = useDraft();
  const { workout } = useWorkout();
  const { unit, kit, level, history } = strength;
  const goal = goalOf(strength.prefs.setup);
  const large = fontScale > layout.largeText;
  // Past the picture, the header stops being see-through and says which exercise this is.
  const [past, setPast] = useState(false);
  const [all, setAll] = useState(false);

  const plan = target === "draft" ? draft?.plan : target === "live" && workout ? currentPlan(workout) : null;
  const swapping = params.swap ? plan?.items.find((i) => i.id === params.swap) : undefined;
  const itself = !!swapping && historyKey(swapping.name) === historyKey(name);
  const inPlan = !!plan?.items.some((i) => historyKey(i.name) === historyKey(name));

  const sessions = sessionsOf(strength.workouts, name, SESSIONS);
  const series = progressSeries(sessions, SESSIONS);
  const best = bestsFrom(strength.workouts).get(historyKey(name));
  const facts: [value: string, label: string][] = [
    ...(best?.weightKg ? [[formatWeight(best.weightKg, unit), "heaviest"] as [string, string]] : []),
    ...(best?.e1rmKg ? [[formatWeight(Math.round(best.e1rmKg * 2) / 2, unit), "1-rep max, estimated"] as [string, string]] : []),
    ...(!best?.weightKg && best?.reps ? [[String(best.reps), "most reps"] as [string, string]] : []),
    ...(best?.seconds ? [[formatSeconds(best.seconds), "longest hold"] as [string, string]] : []),
    [String(best?.sessions ?? 0), best?.sessions === 1 ? "workout" : "workouts"],
  ];

  const guide = exercise ? formGuide(exercise) : null;
  const video = videoFor(exercise?.id);
  const family = exercise?.progression?.family;
  const hurt = strength.prefs.overrides.pain.map((p) => p.id);
  const similar = exercise ? alternativesFor(exercise, kit, hurt).filter((e) => !family || e.progression?.family !== family).slice(0, SIMILAR) : [];

  const open = (e: Exercise) => router.push({ pathname: "/exercise", params: { ...params, id: e.id, name: undefined } });

  function choose() {
    const ctx = { level, unit, history, newId, goal };
    const item = exercise ? buildItem(exercise, roleFor(exercise), ctx) : customItem(name, sessions[0]?.sets.some((s) => s.seconds != null) ? "time" : "reps", ctx);
    chooseExercise(target!, item, swapping, params.always === "1");
    // Back to picking the next one, or past the picker to the plan or workout it was opened from.
    if (params.many) router.back();
    else router.dismissTo(target === "live" ? "/workout" : draft?.session ? "/strength" : "/strength-plan");
  }

  const footer =
    target && plan && !itself ? (
      <>
        {swapping && params.always ? (
          <T variant="small" tone="textMuted" align="center">
            From now on, in your program too.
          </T>
        ) : null}
        <Button label={swapping ? `Swap in for ${swapping.name}` : inPlan ? "Add it again" : "Add to workout"} onPress={choose} />
      </>
    ) : undefined;

  return (
    <Screen
      header
      footer={footer}
      contentStyle={exercise && styles.underHeader}
      onScroll={exercise ? (e) => setPast(e.nativeEvent.contentOffset.y > width / CLOSE_UP - HEADER) : undefined}
    >
      <Stack.Screen
        options={{
          title: past ? name : "",
          headerLeft: () => <SheetClose label="Close" overPicture={!!exercise && !past} />,
          ...(exercise ? { headerTransparent: true, headerStyle: { backgroundColor: past ? t.color.background : "transparent" } } : {}),
        }}
      />
      {exercise ? (
        <View style={styles.hero}>
          <ExerciseHero key={exercise.id} exercise={exercise} />
        </View>
      ) : null}

      <View style={styles.name}>
        <View style={styles.words}>
          <T variant="title" accessibilityRole="header">
            {name}
          </T>
          {exercise ? (
            <>
              <T tone="textSecondary">{worksLine(exercise.muscles)}</T>
              <T variant="small" tone="textMuted">
                {needsLine(exercise)}
              </T>
            </>
          ) : (
            <TextLink lead="Made by you." label="Find a video" onPress={() => openHowTo(name)} />
          )}
        </View>
        {/* The clip covers the athlete who shows it on top. */}
        {video && !large ? <MusclePicture muscles={exercise!.muscles} side={PICTURE} /> : null}
      </View>

      {guide ? (
        <View style={styles.section}>
          <SectionHeader title="How to do it" action={video ? undefined : { label: "Find a video", accessibilityLabel: `Find a video of ${name}, outside the app`, onPress: () => openHowTo(name) }} />
          {exercise?.tip ? <T tone="textSecondary">{`${exercise.tip}.`}</T> : null}
          {guide.steps.map((step, k) => (
            <View key={step} style={styles.step} accessible accessibilityLabel={`${k + 1}. ${step}`}>
              <T variant="metric" tone="accent" numeric style={styles.number}>
                {k + 1}
              </T>
              <T style={styles.text}>{step}</T>
            </View>
          ))}
        </View>
      ) : null}

      {guide && guide.mistakes.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Watch out for" />
          {guide.mistakes.map((m) => (
            <View key={m} style={styles.step}>
              <View style={[styles.number, styles.cross, { height: type.body.lineHeight * fontScale }]}>
                <Icon name="xmark" size={13} color={t.color.warning} />
              </View>
              <T tone="textSecondary" style={styles.text}>
                {m}
              </T>
            </View>
          ))}
        </View>
      ) : null}

      {sessions.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Your numbers" subtitle="Entered by you" />
          <View style={styles.facts}>
            {facts.map(([value, label]) => (
              <View key={label} style={[styles.fact, large && styles.alone]}>
                <Stat {...splitUnit(value)} label={label} />
              </View>
            ))}
          </View>
          {series ? <ProgressChart series={series} unit={unit} /> : null}
          <View>
            {sessions.slice(0, all ? undefined : FIRST).map((s, k) => (
              <View key={s.at} style={[styles.session, k > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border }]} accessible>
                <T variant="small" tone="textMuted" style={styles.date}>
                  {day(s.at)}
                </T>
                <T variant="label" numeric style={styles.sets}>
                  {setsLine(s.sets, unit)}
                </T>
              </View>
            ))}
            {sessions.length > FIRST ? <TextLink label={all ? "Show fewer" : `Show all ${sessions.length}`} onPress={() => setAll(!all)} /> : null}
          </View>
          {best?.e1rmKg ? (
            <T variant="caption" tone="textMuted">
              Estimated 1-rep max uses the Epley formula on your sets of 12 reps or fewer. A guide, not a test.
            </T>
          ) : null}
        </View>
      ) : exercise ? null : (
        <T tone="textMuted">Your numbers show here once you&apos;ve logged it.</T>
      )}

      {family ? (
        <View style={styles.section}>
          <SectionHeader title={`${FAMILY_LABEL[family]} ladder`} subtitle="Easiest to hardest. A step is ticked when every set last time reached the top of your range." />
          <LadderView exercise={exercise} kit={kit} cleared={(e) => cleared(e, { level, history, goal })} onOpen={open} />
        </View>
      ) : null}

      {similar.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Similar exercises" subtitle="The same movement or muscle, with your equipment" />
          <View>
            {similar.map((e, k) => (
              <ExerciseLine key={e.id} name={e.name} exercise={e} detail={needsLine(e)} icon="chevron.right" hint="Opens it" divider={k < similar.length - 1} onPress={() => open(e)} />
            ))}
          </View>
        </View>
      ) : null}

      {video ? (
        <T variant="caption" tone="textMuted">
          {`Video: “${video.wgerName}” by ${video.author}, from wger.de, ${VIDEO_LICENSE.name}${video.hostedMb != null ? ", re-encoded smaller for phones" : ""}. `}
          <T variant="caption" tone="link" onPress={() => void Linking.openURL(wgerPage(video))} accessibilityRole="link">
            Source
          </T>
          {"  "}
          <T variant="caption" tone="link" onPress={() => void Linking.openURL(VIDEO_LICENSE.url)} accessibilityRole="link">
            License
          </T>
        </T>
      ) : null}
    </Screen>
  );
}

/** About how tall a sheet's header is. */
const HEADER = 60;
const PICTURE = 72;

const styles = StyleSheet.create({
  underHeader: { paddingTop: 0 },
  hero: { marginHorizontal: -layout.gutter },
  name: { flexDirection: "row", gap: space.md },
  words: { flex: 1, gap: space.xs },
  section: { gap: space.inset },
  step: { flexDirection: "row", gap: space.sm },
  number: { minWidth: 28 },
  // Level with the first line of the text next to it.
  cross: { justifyContent: "center" },
  text: { flex: 1 },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  fact: { flexGrow: 1, flexBasis: 90 },
  alone: { flexBasis: "100%" },
  session: { flexDirection: "row", flexWrap: "wrap", columnGap: space.md, rowGap: space.xxs, paddingVertical: space.inset },
  date: { minWidth: 92 },
  sets: { flexShrink: 1 },
});
