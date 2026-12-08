import { router, Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { dayTotals, flushDiary, refreshDays, refreshGoals, useDiary, type LocalMeal } from "@/features/nutrition/diary";
import { addDays, dayKey, kcalText, remaining, SLOT_LABEL } from "@/features/nutrition/model";
import { editMeal } from "@/features/nutrition/plate";
import { dismissScan, openScan, retryScan, useScans, type Scan } from "@/features/nutrition/scans";
import { Bar, MacroRow } from "@/features/nutrition/ui";
import { useTheme } from "@/theme/theme";
import { layout, radius, space, state } from "@/theme/tokens";

// The Nutrition tab: the day at a glance (calories left, protein, carbs, fat), the meals logged, and one
// obvious way to log more. Private: nothing here is shown to the squad or on Social. When any of the
// day's numbers are estimates they carry "≈", and a line says how rough they can be.

const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];

export default function NutritionScreen() {
  const { session } = useSession();
  const diary = useDiary(session!.user.id);
  const scans = useScans();
  const today = dayKey(new Date());
  const [day, setDay] = useState(today);
  const [refreshing, setRefreshing] = useState(false);

  const meals = diary.days[day] ?? [];
  const totals = dayTotals(meals);
  const goals = diary.goals;
  const target = goals ? { kcal: goals.calories, protein_g: goals.protein_g, carbs_g: goals.carbs_g, fat_g: goals.fat_g } : null;

  async function refresh() {
    setRefreshing(true);
    await Promise.all([flushDiary(), refreshDays(addDays(today, -13), today), refreshGoals()]);
    setRefreshing(false);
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

      <DayStrip today={today} selected={day} onSelect={setDay} logged={(d) => (diary.days[d]?.length ?? 0) > 0} />

      <View style={styles.summary}>
        <CalorieBoard eaten={totals.kcal} target={target?.kcal ?? null} estimated={totals.estimated} isToday={day === today} />
        <MacroRow eaten={totals} target={target} estimated={totals.estimated} />
        {totals.estimated ? (
          <T variant="caption" tone="textMuted">
            ≈ includes estimates from a photo or description. They can be off by a third or more, so check the portions.
          </T>
        ) : null}
      </View>

      {day === today && scans.length > 0 ? (
        <View style={styles.stack}>
          {scans.map((s) => (
            <ScanCard key={s.id} scan={s} />
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title={day === today ? "Today's meals" : "Meals"} />
        {meals.length === 0 ? (
          <T variant="body" tone="textMuted">
            {day === today ? "Nothing logged yet. Log food takes a photo, a barcode, a search or a few words." : "Nothing logged this day."}
          </T>
        ) : (
          <ListGroup>
            {meals.map((m, i) => (
              <ListRow
                key={m.client_meal_id}
                title={m.title}
                subtitle={mealSubtitle(m)}
                value={`${kcalText(m.kcal, m.estimated)} kcal`}
                figure
                onPress={() => open(m)}
                divider={i > 0}
                inset
                accessibilityHint="Opens the meal to check or change it"
              />
            ))}
          </ListGroup>
        )}
      </View>
    </Screen>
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
      <Icon name="target" size={22} color={t.color.accentText} />
    </Pressable>
  );
}

/** The last seven days, today last. A dot marks days with something logged. */
function DayStrip({ today, selected, onSelect, logged }: { today: string; selected: string; onSelect: (d: string) => void; logged: (d: string) => boolean }) {
  const t = useTheme();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <View style={styles.days} accessibilityRole="tablist">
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
            style={({ pressed }) => [styles.day, on && { backgroundColor: t.color.accent }, pressed && !on && { backgroundColor: t.color.surfacePressed }]}
          >
            <T variant="caption" tone={on ? "onAccent" : "textMuted"}>
              {WEEKDAY[date.getDay()]}
            </T>
            <T variant="label" tone={on ? "onAccent" : "text"} numeric>
              {n}
            </T>
            <View style={[styles.dot, { backgroundColor: logged(d) ? (on ? t.color.onAccent : t.color.accentText) : "transparent" }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Calories left (or eaten, with no target yet), on the graphite board. */
function CalorieBoard({ eaten, target, estimated, isToday }: { eaten: number; target: number | null; estimated: boolean; isToday: boolean }) {
  const t = useTheme();
  const approx = estimated ? "≈ " : "";
  if (target === null) {
    return (
      <View style={[styles.board, { backgroundColor: t.color.board }]}>
        <T variant="display" tone="onBoard" numeric>
          {kcalText(eaten, estimated)}
        </T>
        <T variant="small" tone="onBoardMuted">
          calories eaten{isToday ? " today" : ""}
        </T>
        <Pressable accessibilityRole="button" onPress={() => router.push("/nutrition-goals")} hitSlop={space.sm} style={({ pressed }) => [styles.boardLink, pressed && { opacity: state.pressedOpacity }]}>
          <T variant="label" style={{ color: t.color.boardFill }}>
            Set a daily target
          </T>
        </Pressable>
      </View>
    );
  }
  const { left, over } = remaining(target, eaten);
  return (
    <View
      style={[styles.board, { backgroundColor: t.color.board }]}
      accessible
      accessibilityLabel={`${approx}${over > 0 ? `${over} calories over` : `${left} calories left`} of ${target}`}
    >
      <T variant="display" tone="onBoard" numeric>
        {approx}
        {(over > 0 ? over : left).toLocaleString()}
      </T>
      <T variant="small" tone="onBoardMuted">
        {over > 0 ? "calories over the target" : "calories left"}
      </T>
      <Bar value={eaten} total={target} onBoard height={8} />
      <T variant="small" tone="onBoardMuted" numeric>
        {`${kcalText(eaten, estimated)} eaten · ${target.toLocaleString()} target`}
      </T>
    </View>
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
    <View style={[styles.scan, { backgroundColor: t.color.surface }]}>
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
        {scan.status === "analyzing" ? <ActivityIndicator color={t.color.accentText} /> : <Icon name="chevron.right" size={14} color={t.color.textMuted} />}
      </Pressable>
      {failed ? (
        <View style={styles.scanActions}>
          {scan.retry ? <Button label="Try again" variant="secondary" onPress={() => retryScan(scan.id)} /> : null}
          <Button label="Add the foods myself" variant="secondary" onPress={go} />
          <Button label="Discard" variant="ghost" onPress={() => dismissScan(scan.id)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  days: { flexDirection: "row", justifyContent: "space-between" },
  day: { flex: 1, maxWidth: 46, alignItems: "center", gap: space.xxs, paddingVertical: space.sm, borderRadius: radius.field, borderCurve: "continuous" },
  dot: { width: 5, height: 5, borderRadius: 3 },
  summary: { gap: layout.stackGap },
  board: { borderRadius: radius.card, borderCurve: "continuous", padding: layout.cardPadding, gap: space.sm },
  boardLink: { alignSelf: "flex-start", paddingTop: space.xs, minHeight: 32, justifyContent: "center" },
  stack: { gap: space.sm },
  section: { gap: layout.headingGap },
  scan: { borderRadius: radius.tile, borderCurve: "continuous", padding: space.md, gap: space.md },
  scanMain: { flexDirection: "row", alignItems: "center", gap: space.md },
  thumb: { width: 56, height: 56, borderRadius: radius.field },
  scanText: { flex: 1, gap: space.xxs },
  scanActions: { gap: space.sm },
});
