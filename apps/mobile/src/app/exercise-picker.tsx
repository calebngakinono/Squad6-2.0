import { router, Stack, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, ScrollView, SectionList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { SheetClose } from "@/components/sheet-close";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { applyTo, chooseExercise, type Target } from "@/features/strength/actions";
import { useDraft } from "@/features/strength/draft";
import { ExerciseLine, PICTURE } from "@/features/strength/exercise-line";
import { exerciseById, MUSCLE_LABEL, needsLine, type Measure, type Muscle } from "@/features/strength/library";
import { librarySections, type LibraryEntry, type LibrarySection } from "@/features/strength/library-sections";
import { setsLine } from "@/features/strength/lines";
import { removeItem } from "@/features/strength/plan";
import { latelyDone } from "@/features/strength/records";
import { goalOf } from "@/features/strength/setup";
import { newId, ownExercises, rememberCustom, useStrength } from "@/features/strength/store";
import { buildItem, customItem, historyKey, roleFor } from "@/features/strength/templates";
import { currentPlan } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, radius, size, space, state } from "@/theme/tokens";

const MUSCLES = Object.keys(MUSCLE_LABEL) as Muscle[];
const LATELY = 5;

type Params = { target?: string; swap?: string; many?: string };

// Every exercise, by the muscle it trains: to look through (`browse`), to add one or, with `many`, several to a plan, or
// to swap one in for another. The picture opens an exercise; the rest of its line picks it.
export default function ExercisePickerScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<Params>();
  const browse = params.target === "browse";
  const target: Target = params.target === "live" ? "live" : "draft";
  const many = params.many === "1";
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const draft = useDraft();
  const { workout } = useWorkout();
  const [query, setQuery] = useState("");
  // The list may come a moment after the letters, so typing never waits for it.
  const typed = useDeferredValue(query).trim();
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [anyKit, setAnyKit] = useState(false);
  const [always, setAlways] = useState(false);

  const { unit, prefs } = strength;
  const plan = target === "draft" ? draft?.plan : workout ? currentPlan(workout) : null;
  const swapping = params.swap ? plan?.items.find((i) => i.id === params.swap) : undefined;
  const swapFrom = exerciseById(swapping?.exerciseId) ?? null;
  const inPlan = new Set(plan?.items.map((i) => historyKey(i.name)));
  const hurt = prefs.overrides.pain.map((p) => p.id);
  const { sections, hidden, elsewhere, create } = librarySections({
    query: typed,
    muscle,
    anyKit,
    kit: strength.kit,
    hurt,
    lately: latelyDone(strength.workouts, LATELY, many || browse ? undefined : inPlan),
    // The program is made from the library, so it can't go on with one of their own.
    own: always ? [] : ownExercises(strength),
    swapFrom,
  });

  // Another search or muscle starts at the top again.
  const list = useRef<SectionList<LibraryEntry, LibrarySection>>(null);
  useEffect(() => {
    list.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false });
  }, [typed, muscle]);

  if (!plan && !browse) {
    return (
      <Screen header>
        <Stack.Screen options={{ title: "Add exercise" }} />
        <T tone="textMuted">There is no workout plan open.</T>
      </Screen>
    );
  }

  function choose(e: LibraryEntry) {
    const there = many ? plan?.items.find((i) => historyKey(i.name) === historyKey(e.name)) : undefined;
    haptic.select();
    if (there) return applyTo(target, (p) => removeItem(p, there.id));
    const ctx = { level: strength.level, unit, history: strength.history, newId, goal: goalOf(prefs.setup) };
    if (!e.exercise) rememberCustom(e.name, e.measure);
    chooseExercise(target, e.exercise ? buildItem(e.exercise, roleFor(e.exercise), ctx) : customItem(e.name, e.measure, ctx), swapping, always);
    if (!many) router.back();
  }

  async function make(name: string) {
    const measure = await chooseAction<Measure>(
      name,
      [
        { label: "Count reps", value: "reps" },
        { label: "Time a hold", value: "time" },
      ],
      "How do you track it?",
    );
    if (!measure) return;
    choose({ name, measure });
    setQuery("");
    Keyboard.dismiss();
  }

  const open = (e: LibraryEntry) =>
    router.push({ pathname: "/exercise", params: { ...(e.exercise ? { id: e.exercise.id } : { name: e.name }), ...(browse ? {} : { ...params, ...(always ? { always: "1" } : {}) }) } });

  const line = (e: LibraryEntry, section: LibrarySection, divider: boolean) => {
    const picked = many && inPlan.has(historyKey(e.name));
    return (
      <ExerciseLine
        name={e.name}
        exercise={e.exercise}
        detail={e.sets ? setsLine(e.sets, unit) : e.exercise ? needsLine(e.exercise) : e.measure === "time" ? "Timed hold" : "Counts reps"}
        showMuscle={section.key === "found"}
        note={e.exercise && hurt.includes(e.exercise.id) ? "You left this out because it hurt" : !browse && !many && inPlan.has(historyKey(e.name)) ? "In this workout" : undefined}
        icon={browse ? "chevron.right" : swapping ? "arrow.left.arrow.right" : picked ? "checkmark.circle.fill" : "plus"}
        selected={many ? picked : undefined}
        hint={browse ? "Opens it" : swapping ? `Swaps it in for ${swapping.name}` : picked ? "Takes it out again" : "Adds it to your workout"}
        divider={divider}
        onPress={() => (browse ? open(e) : choose(e))}
        onPicture={browse ? undefined : () => open(e)}
      />
    );
  };

  const count = plan?.items.length ?? 0;
  const more = sections.length > 0 ? " more" : "";
  return (
    <Screen
      header
      scroll={false}
      contentStyle={styles.screen}
      footer={many && count > 0 ? <Button label={count === 1 ? "Use this exercise" : `Use these ${count} exercises`} onPress={() => router.back()} /> : undefined}
    >
      <Stack.Screen
        options={{
          title: browse ? "Exercise library" : swapping ? `Swap ${swapping.name}` : many ? "Pick exercises" : "Add exercise",
          headerLeft: () => <SheetClose label={browse || many ? "Close" : "Cancel"} />,
        }}
      />
      <View style={styles.find}>
        <View style={styles.gutter}>
          <TextField
            label="Search exercises"
            labelHidden
            inputMode="search"
            leading={<Icon name="magnifyingglass" size={size.icon.action} color={t.color.textMuted} />}
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises"
            maxLength={60}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.muscles} accessibilityLabel="Filter by muscle">
          <Pill label="All" selected={muscle === null} onPress={() => setMuscle(null)} />
          {MUSCLES.map((m) => (
            <Pill key={m} label={MUSCLE_LABEL[m]} selected={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />
          ))}
        </ScrollView>
      </View>
      <SectionList
        ref={list}
        sections={sections}
        keyExtractor={(e) => e.name}
        renderItem={({ item, index, section }) => line(item, section, index < section.data.length - 1)}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <T variant="heading" accessibilityRole="header" style={[styles.heading, { backgroundColor: t.color.background }]}>
              {section.title}
            </T>
          ) : null
        }
        ListHeaderComponent={
          // For a swap, whether the program should go on with it too.
          swapFrom && prefs.setup ? (
            <View style={styles.keep}>
              <Segmented
                label="How long"
                options={[
                  { value: "once", label: "Just this time" },
                  { value: "always", label: "From now on" },
                ]}
                value={always ? "always" : "once"}
                onChange={(v) => setAlways(v === "always")}
              />
              {typed ? null : (
                <T variant="small" tone="textMuted">
                  {always ? `Your program uses your pick instead of ${swapFrom.name}. You can undo that there.` : `Your program keeps ${swapFrom.name}.`}
                </T>
              )}
            </View>
          ) : undefined
        }
        ListFooterComponent={
          <View style={styles.end}>
            {sections.length === 0 ? (
              <T tone="textMuted">
                {typed ? `Nothing${muscle ? ` for ${MUSCLE_LABEL[muscle].toLowerCase()}` : ""} matches “${typed}”.` : "Nothing here with your equipment."}
                {typed && always ? " Your program can only go on with exercises from the library. For one of your own, choose Just this time." : ""}
              </T>
            ) : null}
            {create && !browse && !always ? (
              <Pressable accessibilityRole="button" onPress={() => void make(create)} style={({ pressed }) => [styles.create, pressed && styles.pressed]}>
                <View style={[styles.tile, { backgroundColor: t.color.surface }]}>
                  <Icon name="plus" size={size.icon.action} color={t.color.accentText} />
                </View>
                <View style={styles.words}>
                  <T variant="headline">{`Create “${create}”`}</T>
                  <T variant="small" tone="textMuted">
                    Your own exercise, kept for next time
                  </T>
                </View>
              </Pressable>
            ) : null}
            {elsewhere > 0 ? <TextLink lead={`${elsewhere}${more} for other muscles.`} label={elsewhere === 1 ? "Show it" : "Show them"} onPress={() => setMuscle(null)} /> : null}
            {hidden > 0 ? <TextLink lead={`${hidden}${more} ${hidden === 1 ? "needs" : "need"} other equipment.`} label={hidden === 1 ? "Show it" : "Show them"} onPress={() => setAnyKit(true)} /> : null}
            {anyKit ? <TextLink lead="Showing exercises for any equipment." label="Only mine" onPress={() => setAnyKit(false)} /> : null}
          </View>
        }
        stickySectionHeadersEnabled
        initialNumToRender={10}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.list}
        contentContainerStyle={{ paddingHorizontal: layout.gutter, paddingBottom: (many && count > 0 ? 0 : insets.bottom) + layout.gutter }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The list scrolls edge to edge under a search that stays.
  screen: { gap: 0, paddingTop: space.xs, paddingBottom: 0, paddingLeft: 0, paddingRight: 0 },
  find: { gap: space.inset, paddingBottom: space.sm },
  gutter: { paddingHorizontal: layout.gutter },
  muscles: { gap: space.sm, paddingHorizontal: layout.gutter, paddingVertical: space.xs },
  list: { flex: 1 },
  heading: { paddingTop: space.md, paddingBottom: space.xs },
  keep: { gap: space.sm, paddingBottom: space.sm },
  end: { paddingTop: space.sm },
  create: { flexDirection: "row", alignItems: "center", gap: space.inset, paddingVertical: space.inset },
  tile: { width: PICTURE, height: PICTURE, borderRadius: radius.field, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  words: { flex: 1, gap: space.xxs },
  pressed: { opacity: state.pressedOpacity },
});
