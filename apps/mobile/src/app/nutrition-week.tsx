import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { dayTotals, useDiary } from "@/features/nutrition/diary";
import { addDays, dayKey, kcalText } from "@/features/nutrition/model";
import { useTheme } from "@/theme/theme";
import { layout, motion, space } from "@/theme/tokens";

// The last seven days: calories per day against the target as bars, and averages over the days that have
// something logged (an empty day isn't a zero, so it doesn't drag the average down). Descriptive only:
// nothing is judged, and nothing here is shared.

const CHART = 160;

export default function NutritionWeekScreen() {
  const t = useTheme();
  const { session } = useSession();
  const diary = useDiary(session!.user.id);
  const today = dayKey(new Date());
  const [width, setWidth] = useState(0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => {
    const meals = diary.days[d] ?? [];
    return { day: d, logged: meals.length > 0, ...dayTotals(meals) };
  });
  const logged = days.filter((d) => d.logged);
  const target = diary.goals?.calories ?? null;
  const avg = (k: "kcal" | "protein_g" | "carbs_g" | "fat_g") => (logged.length ? Math.round(logged.reduce((s, d) => s + d[k], 0) / logged.length) : null);
  const estimated = logged.some((d) => d.estimated);
  const top = Math.max(target ?? 0, ...days.map((d) => d.kcal), 1) * 1.1;
  const barW = width > 0 ? Math.min(28, (width - space.sm * 6) / 7) : 0;
  const yOf = (kcal: number) => CHART - (kcal / top) * CHART;

  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "This week" }} />

      <View style={[styles.card, { backgroundColor: t.color.surface }]}>
        <T variant="small" tone="textMuted">
          Calories, last 7 days
        </T>
        <View style={{ height: CHART }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {target ? (
            <View style={[styles.target, { top: yOf(target), borderColor: t.color.textMuted }]}>
              <T variant="caption" tone="textMuted" numeric style={styles.targetLabel}>
                {`Target ${target.toLocaleString()}`}
              </T>
            </View>
          ) : null}
          <View style={styles.bars}>
            {days.map((d, i) => (
              <View key={d.day} style={styles.barSlot}>
                {d.logged ? (
                  <Animated.View
                    entering={FadeInUp.delay(i * motion.stagger).springify().damping(motion.spring.settle.damping + 4)}
                    style={[styles.bar, { width: barW, height: Math.max(4, CHART - yOf(d.kcal)), backgroundColor: d.day === today ? t.color.accent : t.color.accentSoft }]}
                  />
                ) : (
                  <View style={[styles.empty, { width: barW, backgroundColor: t.color.track }]} />
                )}
              </View>
            ))}
          </View>
        </View>
        <View style={styles.labels} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {days.map((d) => (
            <T key={d.day} variant="caption" tone={d.day === today ? "accent" : "textMuted"} align="center" style={styles.label}>
              {weekday(d.day)}
            </T>
          ))}
        </View>
      </View>

      <View style={[styles.stats, { borderTopColor: t.color.borderStrong, borderBottomColor: t.color.borderStrong }]}>
        <Stat label="Days logged" value={`${logged.length} of 7`} />
        <Stat first={false} label="Average calories" value={avg("kcal") === null ? "–" : kcalText(avg("kcal")!, estimated)} />
        <Stat first={false} label="Average protein" value={avg("protein_g") === null ? "–" : `${estimated ? "≈ " : ""}${avg("protein_g")} g`} sub={diary.goals ? `target ${diary.goals.protein_g} g` : undefined} />
      </View>
      <T variant="caption" tone="textMuted">
        Averages count only days with something logged.{estimated ? " ≈ means some of it is estimated." : ""}
      </T>

      <View style={styles.section}>
        <SectionHeader title="By day" />
        <ListGroup>
          {[...days].reverse().map((d, i) => (
            <ListRow
              key={d.day}
              title={d.day === today ? "Today" : longDay(d.day)}
              subtitle={d.logged ? `P ${Math.round(d.protein_g)} g · C ${Math.round(d.carbs_g)} g · F ${Math.round(d.fat_g)} g` : "Nothing logged"}
              value={d.logged ? `${kcalText(d.kcal, d.estimated)} kcal` : undefined}
              figure
              divider={i > 0}
              inset
            />
          ))}
        </ListGroup>
      </View>
    </Screen>
  );
}

function Stat({ label, value, sub, first = true }: { label: string; value: string; sub?: string; first?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.stat, !first && { borderLeftColor: t.color.border, borderLeftWidth: StyleSheet.hairlineWidth, paddingLeft: space.md }]}>
      <T variant="heading" tone="textMuted" style={styles.statLabel}>
        {label}
      </T>
      <T variant="metric" numeric maxFontSizeMultiplier={1.3}>
        {value}
      </T>
      {sub ? (
        <T variant="caption" tone="textMuted">
          {sub}
        </T>
      ) : null}
    </View>
  );
}

const parse = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const weekday = (day: string) => parse(day).toLocaleDateString([], { weekday: "narrow" });
const longDay = (day: string) => parse(day).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

const styles = StyleSheet.create({
  card: { borderTopWidth: 2, paddingTop: space.md, gap: space.md },
  target: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed" },
  targetLabel: { position: "absolute", right: 0, top: -18 },
  bars: { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  barSlot: { flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  empty: { height: 4, borderRadius: 2 },
  labels: { flexDirection: "row" },
  label: { flex: 1 },
  stats: { flexDirection: "row", borderTopWidth: 2, borderBottomWidth: 2, paddingVertical: space.md },
  stat: { flex: 1, gap: space.xxs },
  statLabel: { fontSize: 14, lineHeight: 18 },
  section: { gap: layout.headingGap },
});
