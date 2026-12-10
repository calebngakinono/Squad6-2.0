import { router, Stack } from "expo-router";
import { FUEL, type FuelWeek } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useCountUp } from "@/components/count-up";
import { Enter } from "@/components/enter";
import { Loading } from "@/components/loading";
import { Ring } from "@/components/ring";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { dayTotals, refreshAll, setWater, skipSetup, useDiary, type LocalMeal } from "@/features/nutrition/diary";
import { loadFuel } from "@/features/nutrition/fuel";
import { MealThumb } from "@/features/nutrition/meal-photo";
import { addDays, dayKey, fuelToday, kcalText, remaining, SLOT_LABEL, weekStart, type Totals } from "@/features/nutrition/model";
import { editMeal } from "@/features/nutrition/plate";
import { dismissScan, openScan, retryScan, useScans, type Scan } from "@/features/nutrition/scans";
import { Bar, Figure, LaneBlock, Stepper } from "@/features/nutrition/ui";
import { useTheme } from "@/theme/theme";
import { layout, motion, radius, space, state } from "@/theme/tokens";

// The Nutrition tab (v2, 2026-12-10, after a study of Cal AI): the day at a glance. A card with calories
// left and a ring of the day eaten, three small cards for protein, carbs and fat left, each with its ring,
// then the meals as cards with their macros, and one obvious way to log more. Private: nothing here is shown to the squad or on Social. When any of the
// day's numbers are estimates they carry "≈", and a line says how rough they can be.

const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];

export default function NutritionScreen() {
  const t = useTheme();
  const { session } = useSession();
  const diary = useDiary(session!.user.id);
  const scans = useScans();
  const today = dayKey(new Date());
  const [day, setDay] = useState(today);
  const [refreshing, setRefreshing] = useState(false);

  // Fuel: re-read whenever a meal this week reaches the server (it's worked out there from the meals).
  const thisWeek = weekStart(today);
  const savedThisWeek = Array.from({ length: 7 }, (_, i) => diary.days[addDays(thisWeek, i)] ?? [])
    .flat()
    .filter((m) => m.state === "saved")
    .map((m) => `${m.client_meal_id}:${m.eaten_at}`)
    .join(",");
  const [fuel, setFuel] = useState<FuelWeek[] | null>(null);
  useEffect(() => {
    loadFuel(new Date().getFullYear()).then(setFuel, () => {});
  }, [savedThisWeek]);

  const meals = diary.days[day] ?? [];
  const totals = dayTotals(meals);
  const goals = diary.goals;
  const target = goals ? { kcal: goals.calories, protein_g: goals.protein_g, carbs_g: goals.carbs_g, fat_g: goals.fat_g } : null;

  async function refresh() {
    setRefreshing(true);
    await refreshAll(today);
    setRefreshing(false);
  }

  if (!diary.goals && !diary.setupSkipped) {
    if (!diary.goalsLoaded) {
      return (
        <Screen header aboveTabBar>
          <Stack.Screen options={{ headerShown: true, title: "Nutrition" }} />
          <Loading label="Loading" fill />
        </Screen>
      );
    }
    return <GetStarted />;
  }

  function open(m: LocalMeal) {
    editMeal(m);
    router.push("/meal");
  }

  return (
    <Screen
      header
      aboveTabBar
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      footer={<Button label="Log food" onPress={() => router.push("/log-food")} accessibilityHint="Scan a meal, search, scan a barcode or type it in" />}
    >
      <Stack.Screen options={{ headerShown: true, title: "Nutrition", headerRight: () => <GoalsButton /> }} />

      <Enter index={0}>
        <DayStrip today={today} selected={day} onSelect={setDay} logged={(d) => (diary.days[d]?.length ?? 0) > 0} />
      </Enter>

      <Enter index={1} style={styles.summary}>
        <CalorieCard eaten={totals.kcal} target={target?.kcal ?? null} estimated={totals.estimated} isToday={day === today} />
        <MacroCards eaten={totals} target={target} estimated={totals.estimated} />
        {totals.estimated ? (
          <T variant="caption" tone="textMuted">
            ≈ includes estimates from a photo or description. They can be off by a third or more, so check the portions.
          </T>
        ) : null}
      </Enter>

      {diary.prefs.water ? (
        <Enter index={2}>
          <WaterCard ml={diary.water[day] ?? 0} target={diary.goals?.water_ml ?? 2000} onChange={(ml) => setWater(day, ml)} />
        </Enter>
      ) : null}

      {day === today && scans.length > 0 ? (
        <View style={styles.stack}>
          {scans.map((s) => (
            <ScanCard key={s.id} scan={s} />
          ))}
        </View>
      ) : null}

      <Enter index={2} style={styles.section}>
        <SectionHeader title={day === today ? "Today's meals" : "Meals"} />
        {meals.length === 0 ? (
          <T variant="body" tone="textMuted">
            {day === today ? "Nothing logged yet. Log food takes a photo, a barcode, a search or a few words." : "Nothing logged this day."}
          </T>
        ) : (
          <View style={styles.stack}>
            {meals.map((m) => (
              <MealCard key={m.client_meal_id} meal={m} onPress={() => open(m)} />
            ))}
          </View>
        )}
      </Enter>

      {day === today ? (
        <Enter index={3}>
          <FuelCard weeks={fuel} thisWeek={thisWeek} today={fuelToday(meals)} />
        </Enter>
      ) : null}

      <Enter index={4}>
        <ListGroup>
          <ListRow
            title="This week"
            subtitle={weekSummary(diary.days, today)}
            leading={<Icon name="chart.bar.fill" size={20} color={t.color.text} />}
            onPress={() => router.push("/nutrition-week")}
            chevron
            inset
          />
          {diary.prefs.weight ? (
            <ListRow
              title="Weight"
              subtitle="Log it and see your 7-day average"
              leading={<Icon name="scalemass" size={20} color={t.color.text} />}
              onPress={() => router.push("/weight")}
              chevron
              divider
              inset
            />
          ) : null}
        </ListGroup>
      </Enter>
    </Screen>
  );
}

/** First visit: a short welcome that leads into the target questions. Logging works without them. */
function GetStarted() {
  const t = useTheme();
  return (
    <Screen
      header
      aboveTabBar
      footer={
        <>
          <Button label="Get started" onPress={() => router.push("/nutrition-setup")} accessibilityHint="A few questions to set your daily calories" />
          <Button label="Skip for now" variant="ghost" onPress={() => skipSetup()} />
        </>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Nutrition" }} />
      <View style={styles.welcome}>
        <Enter index={0} style={styles.welcomeText}>
          <T variant="display" accessibilityRole="header" style={styles.welcomeTitle} maxFontSizeMultiplier={1.2}>
            Your daily target, in a minute
          </T>
          <T variant="body" tone="textMuted">
            Six quick questions about your goal and your body, then calories, protein, carbs and fat for each day. Change any of it later.
          </T>
        </Enter>
        <Enter index={1}>
          <ListGroup>
            {["Log meals by photo, barcode, search or a few words", "Estimates are marked and easy to correct", "Private: never shared with your squad"].map((line, i) => (
              <ListRow key={line} title={line} leading={<Icon name="checkmark.circle.fill" size={20} color={t.color.text} />} divider={i > 0} inset />
            ))}
          </ListGroup>
        </Enter>
      </View>
    </Screen>
  );
}

/** Fuel: personal XP for logging consistently. Never on a leaderboard; amounts never matter. */
function FuelCard({ weeks, thisWeek, today }: { weeks: FuelWeek[] | null; thisWeek: string; today: { counts: boolean; hint: string } }) {
  const t = useTheme();
  const week = weeks?.find((w) => w.week_start === thisWeek);
  const days = week?.days ?? 0;
  const season = weeks?.reduce((sum, w) => sum + w.xp, 0) ?? 0;
  const explain = () =>
    Alert.alert(
      "How Fuel works",
      `A day counts when you log at least ${FUEL.minMeals} meals, ${FUEL.minHoursApart} or more hours apart, by the next day. Each counted day is ${FUEL.xpPerDay} XP, up to ${FUEL.daysPerWeek} days a week.\n\nWhat or how much you eat never matters, and Fuel never counts toward points, your squad or any ranking. It's just for you.`,
    );
  return (
    <LaneBlock>
      <View style={styles.fuelHead}>
        <View style={styles.flex}>
          <T variant="heading" accessibilityRole="header">
            Fuel
          </T>
          <T variant="small" tone="textMuted" numeric>
            {weeks === null ? "Days you log consistently" : `${days} of ${FUEL.daysPerWeek} days this week · ${season.toLocaleString()} XP this season`}
          </T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="How Fuel works" onPress={explain} hitSlop={space.sm} style={({ pressed }) => [styles.headerButton, pressed && { opacity: state.pressedOpacity }]}>
          <Icon name="info.circle" size={20} color={t.color.textMuted} />
        </Pressable>
      </View>
      <View style={styles.fuelMarks} accessible accessibilityLabel={`${days} of ${FUEL.daysPerWeek} Fuel days this week`}>
        {Array.from({ length: FUEL.daysPerWeek }, (_, i) => (
          <FuelMark key={i} filled={i < days} index={i} />
        ))}
      </View>
      <T variant="small" tone={today.counts ? "accent" : "textMuted"}>
        {days >= FUEL.daysPerWeek ? "All five this week. Nice work." : today.hint}
      </T>
    </LaneBlock>
  );
}

function FuelMark({ filled, index }: { filled: boolean; index: number }) {
  return (
    <View style={styles.fuelMark}>
      <Bar value={filled ? 1 : 0} total={1} height={10} delay={index * motion.stagger} />
      <T variant="caption" tone={filled ? "accent" : "textMuted"} numeric align="center">
        {filled ? `+${FUEL.xpPerDay}` : " "}
      </T>
    </View>
  );
}

/** "4 of 7 days logged" over the last seven days. */
function weekSummary(days: Record<string, LocalMeal[]>, today: string): string {
  const logged = Array.from({ length: 7 }, (_, i) => days[addDays(today, -i)] ?? []).filter((d) => d.length > 0).length;
  return `${logged} of the last 7 days logged`;
}

/** Water for the day: a glass (250 ml) at a time toward the target. */
function WaterCard({ ml, target, onChange }: { ml: number; target: number; onChange: (ml: number) => void }) {
  return (
    <LaneBlock>
      <View style={styles.fuelHead}>
        <View style={styles.flex}>
          <T variant="heading" accessibilityRole="header">
            Water
          </T>
          <T variant="small" tone="textMuted" numeric>
            {`${ml.toLocaleString()} of ${target.toLocaleString()} ml`}
          </T>
        </View>
        <Stepper value={String(Math.round(ml / 250))} unit={ml === 250 ? "glass" : "glasses"} label="water, one glass" onMinus={() => onChange(ml - 250)} onPlus={() => onChange(ml + 250)} />
      </View>
      <Bar value={ml} total={target} height={10} />
    </LaneBlock>
  );
}

function mealSubtitle(m: LocalMeal): string {
  const time = new Date(m.eaten_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const status = m.state === "failed" ? (m.error ?? "Not saved. Tap to fix.") : m.state === "saving" ? "Saving…" : null;
  return [SLOT_LABEL[m.slot], time, status].filter(Boolean).join(" · ");
}

function GoalsButton() {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Daily targets"
      onPress={() => router.push("/nutrition-goals")}
      hitSlop={space.sm}
      style={({ pressed }) => [styles.headerButton, pressed && { opacity: state.pressedOpacity }]}
    >
      <Icon name="target" size={22} color={t.color.text} />
    </Pressable>
  );
}

/** The last seven days, today last. A dot marks days with something logged. */
function DayStrip({ today, selected, onSelect, logged }: { today: string; selected: string; onSelect: (d: string) => void; logged: (d: string) => boolean }) {
  const t = useTheme();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <View style={[styles.days, { borderTopColor: t.color.borderStrong, borderBottomColor: t.color.borderStrong }]} accessibilityRole="tablist">
      {days.map((d) => {
        const [y, m, n] = d.split("-").map(Number);
        const date = new Date(y, m - 1, n);
        const on = d === selected;
        return (
          <Pressable
            key={d}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={d === today ? "Today" : date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
            onPress={() => onSelect(d)}
            style={({ pressed }) => [styles.day, pressed && !on && { backgroundColor: t.color.surfacePressed }]}
          >
            <T variant="heading" tone={on ? "accent" : "textMuted"} style={styles.dayName}>
              {WEEKDAY[date.getDay()]}
            </T>
            <T variant="metric" tone={on ? "accent" : "text"} numeric maxFontSizeMultiplier={1.2}>
              {n}
            </T>
            <View style={[styles.dot, { backgroundColor: logged(d) ? t.color.accentText : "transparent" }]} />
            <View style={[styles.dayBar, { backgroundColor: on ? t.color.accentText : "transparent" }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Calories left (or eaten, with no target yet) as the screen's one big figure, on a card with a ring of the
 * day eaten so far. Over the target the ring is full and the figure says "over", never red.
 */
function CalorieCard({ eaten, target, estimated, isToday }: { eaten: number; target: number | null; estimated: boolean; isToday: boolean }) {
  const t = useTheme();
  const approx = estimated ? "≈ " : "";
  const card = [styles.card, { backgroundColor: t.color.surface, borderColor: t.color.border }];
  if (target === null) {
    return (
      <View style={[card, styles.board]}>
        <Figure size={72}>{kcalText(eaten, estimated)}</Figure>
        <T variant="heading" tone="textMuted">
          calories eaten{isToday ? " today" : ""}
        </T>
        <Pressable accessibilityRole="button" accessibilityLabel="Set a daily target" onPress={() => router.push("/nutrition-setup")} hitSlop={space.sm} style={({ pressed }) => [styles.boardLink, pressed && { opacity: state.pressedOpacity }]}>
          <T variant="label" tone="link">
            Set a daily target
          </T>
        </Pressable>
      </View>
    );
  }
  const { left, over } = remaining(target, eaten);
  return (
    <View style={[card, styles.calorie]} accessible accessibilityLabel={`${approx}${over > 0 ? `${over} calories over` : `${left} calories left`}. ${kcalText(eaten, estimated)} eaten of ${target}`}>
      <View style={styles.calorieText}>
        <BigCount text={(over > 0 ? over : left).toLocaleString()} prefix={approx} />
        <T variant="heading" tone="textMuted">
          {over > 0 ? "calories over" : "calories left"}
        </T>
        <T variant="small" tone="textMuted" numeric>
          {`${kcalText(eaten, estimated)} eaten of ${target.toLocaleString()}`}
        </T>
      </View>
      <Ring size={104} stroke={10} progress={target > 0 ? eaten / target : 0} color={t.color.accentText} track={t.color.track}>
        <Icon name="flame.fill" size={26} color={t.color.accentText} />
      </Ring>
    </View>
  );
}

// Each macro's ring holds a food that stands for it (Caleb, 2026-12-10: clearer than its first letter).
const MACROS = [
  { key: "protein_g", label: "Protein", emoji: "🍗" },
  { key: "carbs_g", label: "Carbs", emoji: "🌾" },
  { key: "fat_g", label: "Fat", emoji: "🥑" },
] as const;

/** Protein, carbs and fat as three small cards: grams left (or eaten, with no targets) over a ring. */
function MacroCards({ eaten, target, estimated }: { eaten: Totals; target: Totals | null; estimated: boolean }) {
  const t = useTheme();
  const approx = estimated ? "≈ " : "";
  return (
    <View style={styles.macroCards}>
      {MACROS.map((m, i) => {
        const e = Math.round(eaten[m.key]);
        const goal = target ? Math.round(target[m.key]) : null;
        const { left, over } = goal === null ? { left: e, over: 0 } : remaining(goal, e);
        const word = goal === null ? "eaten" : over > 0 ? "over" : "left";
        return (
          <View
            key={m.key}
            style={[styles.card, styles.macroCard, { backgroundColor: t.color.surface, borderColor: t.color.border }]}
            accessible
            accessibilityLabel={`${m.label}: ${approx}${over > 0 ? over : left} grams ${word}${goal !== null ? `, ${e} of ${goal} eaten` : ""}`}
          >
            <Ring size={56} stroke={6} progress={goal ? e / goal : 0} color={t.color.accentText} track={t.color.track} delay={120 + i * motion.stagger}>
              <Text style={styles.emoji} maxFontSizeMultiplier={1.2} importantForAccessibility="no" accessibilityElementsHidden>
                {m.emoji}
              </Text>
            </Ring>
            <T variant="metric" numeric maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit>
              {approx}
              {(over > 0 ? over : left).toLocaleString()}
              <T variant="small" tone="textMuted">
                {" g"}
              </T>
            </T>
            <T variant="small" tone="textMuted" numberOfLines={1} adjustsFontSizeToFit>
              {`${m.label.toLowerCase()} ${word}`}
            </T>
          </View>
        );
      })}
    </View>
  );
}

/** A logged meal as a card: its photo when there is one, the title on one line, when, its macros, kcal. */
function MealCard({ meal: m, onPress }: { meal: LocalMeal; onPress: () => void }) {
  const t = useTheme();
  const approx = m.estimated ? "≈" : "";
  const macros = `P ${approx}${Math.round(m.protein_g)} · C ${approx}${Math.round(m.carbs_g)} · F ${approx}${Math.round(m.fat_g)} g`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.title}, ${kcalText(m.kcal, m.estimated)} calories. ${mealSubtitle(m)}. Protein ${Math.round(m.protein_g)}, carbs ${Math.round(m.carbs_g)}, fat ${Math.round(m.fat_g)} grams`}
      accessibilityHint="Opens the meal to check or change it"
      onPress={onPress}
      style={({ pressed }) => [styles.card, styles.meal, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface, borderColor: t.color.border }]}
    >
      {m.photo_path ? <MealThumb path={m.photo_path} size={56} /> : null}
      <View style={styles.mealText}>
        <T variant="label" numberOfLines={1}>
          {m.title}
        </T>
        <T variant="small" tone={m.state === "failed" ? "danger" : "textMuted"} numberOfLines={1}>
          {mealSubtitle(m)}
        </T>
        <T variant="small" tone="textMuted" numeric numberOfLines={1}>
          {macros}
        </T>
      </View>
      <View style={styles.mealKcal}>
        <T variant="metric" tone="accent" numeric maxFontSizeMultiplier={1.3}>
          {kcalText(m.kcal, m.estimated)}
        </T>
        <T variant="caption" tone="textMuted">
          kcal
        </T>
      </View>
    </Pressable>
  );
}

/** The big number, counting to its value. */
function BigCount({ text, prefix }: { text: string; prefix: string }) {
  const shown = useCountUp(text);
  return (
    <Figure>
      {prefix}
      {shown}
    </Figure>
  );
}

function ScanCard({ scan }: { scan: Scan }) {
  const t = useTheme();
  const ready = scan.status === "ready";
  const failed = scan.status === "failed";
  const title = ready ? (scan.title ?? "Meal") : failed ? "No estimate" : "Looking at your meal…";
  const count = scan.items?.length ?? 0;
  const detail = ready
    ? `${count} ${count === 1 ? "food" : "foods"} found. Check the portions before saving.`
    : failed
      ? (scan.message ?? "Couldn't get an estimate.")
      : "Usually a few seconds. You can keep using the app.";
  const go = () => {
    if (openScan(scan.id)) router.push("/meal");
  };
  return (
    <LaneBlock style={styles.scan}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${detail}`} disabled={!ready && !failed} onPress={go} style={styles.scanMain}>
        <Image source={{ uri: scan.uri }} style={styles.thumb} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={styles.scanText}>
          <T variant="label" numberOfLines={1}>
            {title}
          </T>
          <T variant="small" tone="textMuted" numberOfLines={3}>
            {detail}
          </T>
        </View>
        {scan.status === "analyzing" ? <ActivityIndicator color={t.color.textMuted} /> : <Icon name="chevron.right" size={14} color={t.color.textMuted} />}
      </Pressable>
      {failed ? (
        <View style={styles.scanActions}>
          {scan.retry ? <Button label="Try again" variant="secondary" onPress={() => retryScan(scan.id)} /> : null}
          <Button label="Add the foods myself" variant="secondary" onPress={go} />
          <Button label="Discard" variant="ghost" onPress={() => dismissScan(scan.id)} />
        </View>
      ) : null}
    </LaneBlock>
  );
}

const styles = StyleSheet.create({
  headerButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  days: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth, paddingTop: space.xs },
  day: { flex: 1, maxWidth: 52, alignItems: "center", gap: space.xxs, paddingTop: space.sm, borderRadius: radius.field, borderCurve: "continuous" },
  dayName: { fontSize: 14, lineHeight: 16 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  dayBar: { alignSelf: "stretch", height: 3, borderRadius: radius.pill, marginTop: space.xxs },
  card: { borderRadius: radius.card, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, padding: space.lg },
  calorie: { flexDirection: "row", alignItems: "center", gap: space.md },
  calorieText: { flex: 1, gap: space.xxs },
  macroCards: { flexDirection: "row", gap: space.sm },
  emoji: { fontSize: 22, lineHeight: 28 },
  macroCard: { flex: 1, alignItems: "center", gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.md },
  meal: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md },
  mealText: { flex: 1, gap: space.xxs },
  mealKcal: { alignItems: "flex-end" },
  summary: { gap: layout.stackGap },
  board: { gap: space.xs },
  dayLine: { gap: space.sm, paddingTop: space.md },
  lineNumbers: { flexDirection: "row", justifyContent: "space-between" },
  boardLink: { alignSelf: "flex-start", paddingTop: space.xs, minHeight: 32, justifyContent: "center" },
  stack: { gap: space.sm },
  section: { gap: layout.headingGap },
  scan: { gap: space.md },
  scanMain: { flexDirection: "row", alignItems: "center", gap: space.md },
  thumb: { width: 56, height: 56, borderRadius: radius.field },
  scanText: { flex: 1, gap: space.xxs },
  scanActions: { gap: space.sm },
  flex: { flex: 1 },
  welcome: { flexGrow: 1, justifyContent: "center", gap: space.xl, paddingVertical: space.lg },
  welcomeText: { gap: space.md },
  welcomeTitle: { fontSize: 52, lineHeight: 52, textTransform: "uppercase", letterSpacing: -0.4 },
  fuelHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  fuelMarks: { flexDirection: "row", gap: space.xs },
  fuelMark: { flex: 1, gap: space.xxs },
});
