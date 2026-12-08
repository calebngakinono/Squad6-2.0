import type { Answers, OnboardingStep } from "@squad-six/shared";
import { cityLabel } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { CelebrationRing } from "@/components/celebration-ring";
import { useCountUp } from "@/components/count-up";
import { PressScale } from "@/components/press-scale";
import { Progress } from "@/components/progress";
import { T } from "@/components/screen-text";
import { loadCity } from "@/features/cities/api";
import { Ring } from "@/components/ring";
import { elevationStyle, useTheme } from "@/theme/theme";
import { borderWidth, minTouch, motion, radius, size, space } from "@/theme/tokens";
import { gapView, planView } from "./view";

type InfoStep = Extract<OnboardingStep, { type: "info" }>;
type Item = { title: string; body: string };

// The screens of the onboarding that are not plain questions. Copy comes from the flow config;
// numbers come only from the person's own answers.

/** Back chevron and step progress, at the top of every screen between the welcome and the Pro offer. */
export function OnboardingHeader({ value, total, onBack }: { value: number; total: number; onBack?: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.headerRow}>
      {onBack ? (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          hitSlop={space.sm}
          style={({ pressed }) => [styles.back, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface }]}
        >
          <View style={[styles.backChevron, { borderColor: t.color.text }]} />
        </PressScale>
      ) : (
        <View style={styles.backSpacer} />
      )}
      <View style={styles.progress}>
        <Progress value={value} total={total} label="Setup progress" />
      </View>
    </View>
  );
}

/** Title and optional body, the top of every onboarding screen. */
export function StepHeading({ title, body, large = false }: { title: string; body?: string; large?: boolean }) {
  return (
    <View style={styles.heading}>
      <T variant={large ? "display" : "title"} accessibilityRole="header">
        {title}
      </T>
      {body ? <T tone="textMuted">{body}</T> : null}
    </View>
  );
}

/**
 * The welcome picture: your ring in the middle and five teammates' rings around it, each sweeping in one
 * after another, on a glowing board. The app's one picture of what Squad Six is, drawn from the tokens.
 * It shows no numbers or names, so it cannot be mistaken for real activity.
 */
export function SquadSeats() {
  const t = useTheme();
  const fills = [0.8, 0.5, 1, 0.35, 0.65];
  const box = 248;
  const orbit = 92;
  return (
    <View
      style={[styles.seats, { backgroundColor: t.color.board }, elevationStyle(t.elevation.raised, t.color)]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ width: box, height: box }}>
        {fills.map((f, i) => {
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / fills.length;
          const size = 58;
          return (
            <View key={i} style={{ position: "absolute", left: box / 2 + orbit * Math.cos(angle) - size / 2, top: box / 2 + orbit * Math.sin(angle) - size / 2 }}>
              <Ring size={size} stroke={7} progress={f} color={f >= 1 ? t.color.boardFill : t.color.onBoardMuted} track={t.color.boardTrack} delay={motion.duration.slow + i * 120} />
            </View>
          );
        })}
        <View style={{ position: "absolute", left: box / 2 - 54, top: box / 2 - 54 }}>
          <Ring size={108} stroke={13} progress={0.75} color={t.color.boardFill} track={t.color.boardTrack} delay={motion.duration.base} />
        </View>
      </View>
    </View>
  );
}

export function WelcomeLayout({ step }: { step: InfoStep }) {
  return (
    <View style={styles.welcome}>
      <SquadSeats />
      <StepHeading title={step.title} body={step.body} large />
    </View>
  );
}

export function GapLayout({ step, answers }: { step: InfoStep; answers: Answers }) {
  const v = gapView(step, answers);
  return (
    <View style={styles.block}>
      <T variant="title" accessibilityRole="header">
        {v.title}
      </T>
      {v.number !== null ? (
        <View style={styles.figure} accessible accessibilityLabel={`${v.number} ${v.unit}`}>
          <GapNumber value={v.number.toLocaleString("en-US")} />
          <T variant="label" tone="textMuted">
            {v.unit}
          </T>
        </View>
      ) : null}
      {v.body ? <T tone="textMuted">{v.body}</T> : null}
    </View>
  );
}

/** The gap screen's figure: the person's own number, counting up in accent. */
function GapNumber({ value }: { value: string }) {
  const shown = useCountUp(value);
  return (
    <T variant="display" tone="accent" numeric style={styles.gapNumber}>
      {shown}
    </T>
  );
}

/** A short numbered sequence (how it works). The numbers carry the order, so they stay. */
export function NumberedItems({ items }: { items: Item[] }) {
  const t = useTheme();
  return (
    <View style={styles.items}>
      {items.map((item, i) => (
        <View key={item.title} style={styles.item}>
          <View style={[styles.index, { backgroundColor: t.color.accentSoft }]}>
            <T variant="label" tone="accent" numeric>
              {i + 1}
            </T>
          </View>
          <View style={styles.itemText}>
            <T variant="label">{item.title}</T>
            <T variant="small" tone="textMuted">
              {item.body}
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}

export function PlanLayout({ step, answers }: { step: InfoStep; answers: Answers }) {
  const t = useTheme();
  const cityId = answers[step.params.city];
  const [cityName, setCityName] = useState<string | null>(null);
  useEffect(() => {
    if (typeof cityId !== "number") return;
    let active = true;
    loadCity(cityId)
      .then((c) => active && setCityName(c ? cityLabel(c) : null))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cityId]);

  const v = planView(step, answers, cityName, new Date());
  return (
    <View style={styles.block}>
      {/* The plan is the payoff of the questions: celebrate it. */}
      <CelebrationRing size={112} />
      <StepHeading title={v.title} body={step.body} />
      <Card>
        {v.rows.map((row, i) => (
          <View
            key={row.label}
            style={[styles.planRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border }]}
            accessible
            accessibilityLabel={`${row.label}: ${row.value}`}
          >
            <T variant="caption" tone="textMuted">
              {row.label}
            </T>
            <T variant="headline">{row.value}</T>
          </View>
        ))}
      </Card>
    </View>
  );
}

/** What Pro adds. A plain list: Pro is optional and the free app is complete without it. */
export function ProItems({ items }: { items: Item[] }) {
  const t = useTheme();
  return (
    <View style={styles.items}>
      {items.map((item) => (
        <View key={item.title} style={styles.item}>
          <View style={[styles.dot, { backgroundColor: t.color.accent }]} />
          <View style={styles.itemText}>
            <T variant="label">{item.title}</T>
            <T variant="small" tone="textMuted">
              {item.body}
            </T>
          </View>
        </View>
      ))}
    </View>
  );
}


const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch },
  // A circular icon button on soft cloud.
  back: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  backChevron: {
    width: size.chevron + 2,
    height: size.chevron + 2,
    borderLeftWidth: borderWidth.thick,
    borderBottomWidth: borderWidth.thick,
    transform: [{ translateX: space.xxs }, { rotate: "45deg" }],
  },
  backSpacer: { width: 40, height: 40 },
  progress: { flex: 1 },
  heading: { gap: space.sm + space.xs },
  block: { gap: space.lg },
  welcome: { flexGrow: 1, justifyContent: "flex-end", gap: space.xl, paddingBottom: space.lg },
  seats: { alignItems: "center", justifyContent: "center", borderRadius: radius.card, borderCurve: "continuous", paddingVertical: space.lg },
  gapNumber: { fontSize: 72, lineHeight: 76, letterSpacing: -0.5 },
  figure: { gap: space.xxs },
  items: { gap: space.lg },
  item: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  index: { width: 32, height: 32, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  dot: { width: space.sm, height: space.sm, borderRadius: radius.pill, marginTop: space.sm, marginHorizontal: space.sm + space.xs },
  itemText: { flex: 1, gap: space.xxs },
  planRow: { gap: space.xxs, paddingVertical: space.sm + space.xs },
});
