import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { useTheme } from "@/theme/theme";
import { Pill } from "@/components/badge";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SheetClose } from "@/components/sheet-close";
import { SectionHeader } from "@/components/section-header";
import { TextField } from "@/components/text-field";
import { chooseAction } from "@/lib/action-sheet";
import { useSession } from "@/lib/session";
import { applyTo, type Target } from "@/features/strength/actions";
import { useDraft } from "@/features/strength/draft";
import { alternativesFor, canDo, exerciseById, EXERCISES, MUSCLE_LABEL, searchExercises, type Exercise, type Measure, type Muscle } from "@/features/strength/library";
import { addItem, replaceItem, type PlanItem } from "@/features/strength/plan";
import { goalOf } from "@/features/strength/setup";
import { alwaysSwap, newId, ownExercises, rememberCustom, useStrength } from "@/features/strength/store";
import { buildItem, customItem, roleFor } from "@/features/strength/templates";
import { currentPlan } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { minTouch, radius, space } from "@/theme/tokens";

const MUSCLES = Object.keys(MUSCLE_LABEL) as Muscle[];

// Choose an exercise to add, or to swap in for one in the plan. Good swaps (same movement, your
// equipment) come first; anything not in the library can be created, and is remembered for next time.
export default function ExercisePickerScreen() {
  const t = useTheme();
  const { target: rawTarget, swap, always } = useLocalSearchParams<{ target?: string; swap?: string; always?: string }>();
  // browse: the exercise library on its own (from the Gym screen); a row opens the exercise.
  const browse = rawTarget === "browse";
  const target: Target = rawTarget === "live" ? "live" : "draft";
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const draft = useDraft();
  const { workout } = useWorkout();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [allEquipment, setAllEquipment] = useState(false);

  const plan = target === "draft" ? draft?.plan : workout ? currentPlan(workout) : null;
  const swapping = swap ? plan?.items.find((i) => i.id === swap) : undefined;
  const swapFrom = exerciseById(swapping?.exerciseId);
  const inPlan = new Set(plan?.items.map((i) => i.exerciseId).filter(Boolean));
  const ctx = { level: strength.level, unit: strength.unit, history: strength.history, newId, goal: goalOf(strength.prefs.setup) };

  const matches = (e: Exercise) => (muscle === null || e.muscles.includes(muscle)) && (allEquipment || canDo(e, strength.kit));
  // Never suggest something the person said hurt.
  const hurt = strength.prefs.overrides.pain.map((p) => p.id);
  const swaps = swapFrom && !query && muscle === null ? alternativesFor(swapFrom, strength.kit, hurt).slice(0, 5) : [];
  // "Always use another exercise": the choice also replaces it in the program from now on.
  const keep = always === "1" && swapFrom !== undefined;
  const library = searchExercises(query, EXERCISES).filter(matches);
  const own = ownExercises(strength).filter((c) => !query.trim() || c.name.toLowerCase().includes(query.trim().toLowerCase()));
  const exact = query.trim() && [...library.map((e) => e.name), ...own.map((c) => c.name)].some((n) => n.toLowerCase() === query.trim().toLowerCase());

  if (!plan && !browse) {
    return (
      <Screen header>
        <Stack.Screen options={{ title: "Add exercise" }} />
        <T tone="textMuted">There is no workout plan open.</T>
      </Screen>
    );
  }

  function choose(item: PlanItem) {
    applyTo(target, (p) => (swapping ? replaceItem(p, swapping.id, item, newId) : addItem(p, item)));
    if (keep && item.exerciseId) alwaysSwap(swapFrom.id, item.exerciseId);
    router.back();
  }

  async function create(name: string) {
    const measure = await chooseAction<Measure>(name, [
      { label: "Count reps", value: "reps" },
      { label: "Time a hold (seconds)", value: "time" },
    ], "How do you track this exercise?");
    if (!measure) return;
    rememberCustom(name, measure);
    choose(customItem(name, measure, ctx));
  }

  function startCreate() {
    const typed = query.trim();
    if (typed) return void create(typed);
    if (Platform.OS === "ios") {
      Alert.prompt("New exercise", "Name it the way you'd say it at the gym.", (name) => {
        if (name?.trim()) void create(name.trim().slice(0, 60));
      });
    } else {
      Alert.alert("New exercise", "Type its name in the search box, then tap Create.");
    }
  }

  const row = (e: Exercise, k: number, list: readonly Exercise[]) => (
    <ListRow
      key={e.id}
      inset
      title={e.name}
      subtitle={[e.muscles.map((m) => MUSCLE_LABEL[m]).join(", "), inPlan.has(e.id) ? "In your plan" : null].filter(Boolean).join(" · ")}
      divider={k < list.length - 1}
      chevron={browse}
      onPress={() => (browse ? router.push({ pathname: "/exercise", params: { id: e.id } }) : choose(buildItem(e, roleFor(e), ctx)))}
      accessibilityHint={browse ? "Opens the exercise" : swapping ? `Swaps it in for ${swapping.name}` : "Adds it to your workout"}
      trailing={browse ? undefined : <PreviewButton name={e.name} onPress={() => router.push({ pathname: "/exercise", params: { id: e.id, target, ...(swap ? { swap } : {}), ...(keep ? { always: "1" } : {}) } })} />}
    />
  );

  return (
    <Screen header>
      <Stack.Screen
        options={{
          title: browse ? "Exercise library" : swapping ? `Swap ${swapping.name}` : "Add exercise",
          headerLeft: () => <SheetClose label={browse ? "Close" : "Cancel"} />,
        }}
      />
      {keep && (
        <T variant="small" tone="textMuted">
          {`Your pick replaces ${swapFrom.name} in your program from now on. You can undo it from the Workout section.`}
        </T>
      )}
      <TextField label="Search exercises" value={query} onChangeText={setQuery} placeholder="Squat, curl, shoulders…" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      <View style={styles.pills} accessibilityLabel="Filter by muscle">
        <Pill label="All" selected={muscle === null} onPress={() => setMuscle(null)} />
        {MUSCLES.map((m) => (
          <Pill key={m} label={MUSCLE_LABEL[m]} selected={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />
        ))}
      </View>

      {!browse && (
      <ListGroup>
        <ListRow
          inset
          divider={false}
          leading={<Icon name="plus" size={20} color={t.color.text} />}
          title={query.trim() && !exact ? `Create “${query.trim()}”` : "Create your own exercise"}
          subtitle="Not on the list? Add it. Squad Six remembers it next time."
          onPress={startCreate}
        />
      </ListGroup>
      )}

      {swaps.length > 0 && (
        <View style={styles.section}>
          <SectionHeader title="Good swaps" subtitle={`Same movement as ${swapFrom!.name}, with your equipment`} />
          <ListGroup>{swaps.map(row)}</ListGroup>
        </View>
      )}

      {own.length > 0 && muscle === null && (
        <View style={styles.section}>
          <SectionHeader title="Your exercises" />
          <ListGroup>
            {own.map((c, k) => (
              <ListRow
                key={c.name}
                inset
                title={c.name}
                subtitle={c.measure === "time" ? "Timed hold" : "Reps"}
                divider={k < own.length - 1}
                onPress={() => {
                  if (browse) return router.push({ pathname: "/exercise", params: { name: c.name } });
                  rememberCustom(c.name, c.measure);
                  choose(customItem(c.name, c.measure, ctx));
                }}
              />
            ))}
          </ListGroup>
        </View>
      )}

      <View style={styles.section}>
        <SectionHeader
          title={allEquipment ? "All exercises" : "Exercises for your equipment"}
          action={{ label: allEquipment ? "Only mine" : "Show all", onPress: () => setAllEquipment(!allEquipment), accessibilityLabel: allEquipment ? "Show only exercises for your equipment" : "Show exercises for all equipment" }}
        />
        {library.length > 0 ? (
          <ListGroup>{library.map(row)}</ListGroup>
        ) : (
          <T tone="textMuted">No exercises match. Create it above, or show exercises for all equipment.</T>
        )}
      </View>
    </Screen>
  );
}

/** Opens the exercise (demo, how to, your numbers) before choosing it. */
function PreviewButton({ name, onPress }: { name: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Preview ${name}`}
      hitSlop={space.xs}
      onPress={onPress}
      style={({ pressed }) => [styles.preview, pressed && { backgroundColor: t.color.surfacePressed }]}
    >
      <Icon name="info.circle" size={22} color={t.color.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  preview: { width: minTouch, height: minTouch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginRight: -space.sm },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  section: { gap: space.sm },
});
