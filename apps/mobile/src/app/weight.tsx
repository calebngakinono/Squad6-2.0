import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { Pill } from "@/components/badge";
import { Button } from "@/components/button";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useSession } from "@/lib/session";
import { setPrefs, useDiary } from "@/features/nutrition/diary";
import { dayKey, kgToLb, lbToKg } from "@/features/nutrition/model";
import { Ruler } from "@/features/nutrition/ruler";
import { deleteWeight, loadWeights, saveWeight } from "@/features/nutrition/weight";
import { average7, averageChange, type WeightEntry } from "@/features/nutrition/weight-trend";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

// Weight: log today's on the ruler, see the last 90 days as a line, and the 7-day average that matters
// more than any single day. Private and optional (turned on in Daily targets). No goal weight, no
// colours for up or down: a change is just a number.

export default function WeightScreen() {
  const t = useTheme();
  const { session } = useSession();
  const userId = session!.user.id;
  const diary = useDiary(userId);
  const unit = diary.prefs.weightUnit;
  const today = dayKey(new Date());
  const [entries, setEntries] = useState<WeightEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kg, setKg] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  // A typed weight outside the ruler's span moves the span to it.
  const [anchor, setAnchor] = useState<number | null>(null);

  useEffect(() => {
    loadWeights(today).then(
      (rows) => setEntries(rows),
      () => setFailed(true),
    );
  }, [today]);

  const last = entries?.at(-1) ?? null;
  const value = kg ?? last?.weight_kg ?? diary.goals?.weight_kg ?? 70;
  // The ruler spans ±25 kg (±55 lb) around the last known weight, so it stays light to draw.
  const center = Math.round(anchor ?? last?.weight_kg ?? diary.goals?.weight_kg ?? 70);
  const typed = (v: number) => {
    const k = Math.min(300, Math.max(30, Math.round(v * 10) / 10));
    setKg(k);
    if (k < loKg || k > hiKg) setAnchor(k);
  };
  const loKg = Math.max(30, center - 25);
  const hiKg = Math.min(300, center + 25);
  const show = (v: number) => (unit === "kg" ? `${v.toFixed(1)} kg` : `${kgToLb(v)} lb`);
  const avg = entries ? average7(entries, today) : null;
  const change = entries ? averageChange(entries, today) : null;
  const loggedToday = entries?.some((e) => e.local_date === today) ?? false;

  async function save() {
    setBusy(true);
    try {
      await saveWeight(userId, today, value);
      setEntries((list) => [...(list ?? []).filter((e) => e.local_date !== today), { local_date: today, weight_kg: Math.round(value * 10) / 10 }]);
      setKg(null);
    } catch {
      Alert.alert("Not saved", "Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function remove(e: WeightEntry) {
    Alert.alert("Delete this entry?", `${show(e.weight_kg)} on ${dateText(e.local_date)}`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          void deleteWeight(e.local_date).then(
            () => setEntries((list) => (list ?? []).filter((x) => x.local_date !== e.local_date)),
            () => Alert.alert("Not deleted", "Check your connection and try again."),
          ),
      },
    ]);
  }

  return (
    <Screen header footer={<Button label={loggedToday ? "Update today's weight" : "Save today's weight"} busy={busy} onPress={() => void save()} />}>
      <Stack.Screen options={{ headerShown: true, title: "Weight" }} />
      {failed ? <Notice message="Couldn't load your entries. Check your connection." action={{ label: "Back", onPress: () => router.back() }} /> : null}

      <View style={styles.units}>
        <Pill label="kg" selected={unit === "kg"} onPress={() => setPrefs({ weightUnit: "kg" })} />
        <Pill label="lb" selected={unit === "lb"} onPress={() => setPrefs({ weightUnit: "lb" })} />
      </View>
      {entries === null && !failed ? null : unit === "kg" ? (
        <Ruler key={`kg-${center}`} label="Today's weight" min={loKg} max={hiKg} step={0.1} major={10} value={Math.round(value * 10) / 10} onChange={setKg} format={(v) => v.toFixed(1)} unit="kg" onType={typed} />
      ) : (
        <Ruler key={`lb-${center}`} label="Today's weight" min={kgToLb(loKg)} max={kgToLb(hiKg)} step={1} value={kgToLb(value)} onChange={(v) => setKg(lbToKg(v))} format={(v) => String(v)} unit="lb" onType={(v) => typed(lbToKg(v))} />
      )}

      {entries && entries.length > 0 ? (
        <View style={[styles.card, { borderTopColor: t.color.borderStrong }]}>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <T variant="heading" tone="textMuted">
                7-day average
              </T>
              <T variant="display" numeric maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1} style={styles.big}>
                {avg === null ? "–" : show(avg)}
              </T>
            </View>
            <View style={styles.stat}>
              <T variant="heading" tone="textMuted">
                Since 4 weeks ago
              </T>
              <T variant="display" numeric maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1} style={styles.big}>
                {change === null ? "–" : `${change > 0 ? "+" : change < 0 ? "−" : ""}${unit === "kg" ? `${Math.abs(change).toFixed(1)} kg` : `${Math.abs(kgToLb(change))} lb`}`}
              </T>
            </View>
          </View>
          <Trend entries={entries} format={show} />
          <T variant="caption" tone="textMuted">
            Daily weight moves with water, salt and food; the average says more than any one day.
          </T>
        </View>
      ) : entries ? (
        <T variant="body" tone="textMuted">
          No entries yet. Weigh in when it suits you; mornings are the most consistent.
        </T>
      ) : null}

      {entries && entries.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Entries" />
          <ListGroup>
            {[...entries]
              .reverse()
              .slice(0, 14)
              .map((e, i) => (
                <ListRow key={e.local_date} title={show(e.weight_kg)} subtitle={dateText(e.local_date)} onPress={() => remove(e)} accessibilityHint="Deletes this entry" divider={i > 0} inset figure />
              ))}
          </ListGroup>
        </View>
      ) : null}
    </Screen>
  );
}

function dateText(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

/** The entries as a line over time: recessive guides at the lowest and highest, the latest marked. */
function Trend({ entries, format }: { entries: WeightEntry[]; format: (kg: number) => string }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const height = 132;
  const pad = 8;
  const values = entries.map((e) => e.weight_kg);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = Math.max(1, hi - lo);
  const first = new Date(entries[0].local_date).getTime();
  const lastT = new Date(entries[entries.length - 1].local_date).getTime();
  const range = Math.max(1, lastT - first);
  const x = (e: WeightEntry) => (entries.length === 1 ? width / 2 : pad + ((new Date(e.local_date).getTime() - first) / range) * (width - pad * 2));
  const y = (kg: number) => pad + (1 - (kg - lo) / span) * (height - pad * 2);
  const path = entries.map((e, i) => `${i === 0 ? "M" : "L"}${x(e).toFixed(1)},${y(e.weight_kg).toFixed(1)}`).join(" ");
  const latest = entries[entries.length - 1];
  return (
    <View accessible accessibilityLabel={`Weight from ${format(entries[0].weight_kg)} to ${format(latest.weight_kg)}, lowest ${format(lo)}, highest ${format(hi)}`}>
      <View style={styles.axis}>
        <T variant="caption" tone="textMuted" numeric>
          {format(hi)}
        </T>
      </View>
      <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Line x1={0} x2={width} y1={y(hi)} y2={y(hi)} stroke={t.color.border} strokeWidth={1} />
            <Line x1={0} x2={width} y1={y(lo)} y2={y(lo)} stroke={t.color.border} strokeWidth={1} />
            {entries.length > 1 ? <Path d={path} stroke={t.color.accentText} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
            {entries.map((e) => (
              <Circle key={e.local_date} cx={x(e)} cy={y(e.weight_kg)} r={e === latest ? 5 : 3} fill={e === latest ? t.color.accentText : t.color.surface} stroke={t.color.accentText} strokeWidth={2} />
            ))}
          </Svg>
        ) : null}
      </View>
      <View style={styles.axisRow}>
        <T variant="caption" tone="textMuted" numeric>
          {format(lo)}
        </T>
        <T variant="caption" tone="textMuted">
          {`${dateText(entries[0].local_date)} – ${dateText(latest.local_date)}`}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  units: { flexDirection: "row", gap: space.sm, alignSelf: "center" },
  card: { borderTopWidth: 2, paddingTop: space.md, gap: space.md },
  big: { fontSize: 44, lineHeight: 46 },
  stats: { flexDirection: "row", gap: layout.stackGap },
  stat: { flex: 1, gap: space.xxs },
  axis: { paddingBottom: space.xxs },
  axisRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: space.xxs },
  section: { gap: layout.headingGap },
});
