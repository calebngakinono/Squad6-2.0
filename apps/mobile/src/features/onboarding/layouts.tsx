import type { Answers, OnboardingStep } from "@squad-six/shared";
import { cityLabel } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeInRight, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Rect } from "react-native-svg";
import { CelebrationRing } from "@/components/celebration-ring";
import { useCountUp } from "@/components/count-up";
import { PressScale } from "@/components/press-scale";
import { Progress } from "@/components/progress";
import { T } from "@/components/screen-text";
import { loadCity } from "@/features/cities/api";
import { useTheme } from "@/theme/theme";
import { borderWidth, layout, minTouch, motion, radius, size, space } from "@/theme/tokens";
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
 * The welcome picture: a running track seen from above, its six lanes drawing themselves one after another
 * from the outside in, the inside lane last and in volt (you). Six lanes for a squad of six. It shows no
 * numbers or names, so it cannot be mistaken for real activity. Under Reduce Motion it is drawn at once.
 */
export function TrackWelcome() {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const w = Math.min(width - layout.gutter * 2, 420);
  const h = Math.round(w * 0.62);
  const lane = 11;
  return (
    <View style={{ width: w, height: h, alignSelf: "center" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={w} height={h}>
        {LANES.map((i) => (
          <LaneLine key={i} index={i} w={w} h={h} lane={lane} color={i === LANES.length - 1 ? t.color.accentText : t.color.text} />
        ))}
        <Rect
          x={lane * LANES.length + 4}
          y={lane * LANES.length + 4}
          width={w - 2 * (lane * LANES.length + 4)}
          height={h - 2 * (lane * LANES.length + 4)}
          rx={(h - 2 * (lane * LANES.length + 4)) / 2}
          fill={t.color.board}
        />
      </Svg>
    </View>
  );
}

const LANES = [0, 1, 2, 3, 4, 5];
const AnimatedRect = Animated.createAnimatedComponent(Rect);

/** One lane line of the welcome track, drawn on with a stroke that runs all the way round. */
function LaneLine({ index, w, h, lane, color }: { index: number; w: number; h: number; lane: number; color: string }) {
  const reduced = useReducedMotion();
  const inset = 1 + index * lane;
  const rw = w - inset * 2;
  const rh = h - inset * 2;
  const perimeter = 2 * (rw - rh) + Math.PI * rh;
  const drawn = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    drawn.value = withDelay(motion.duration.base + index * 140, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [drawn, index, reduced]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: perimeter * (1 - drawn.value) }));
  return (
    <AnimatedRect
      x={inset}
      y={inset}
      width={rw}
      height={rh}
      rx={rh / 2}
      fill="none"
      stroke={color}
      strokeWidth={index === LANES.length - 1 ? 3 : 2}
      strokeDasharray={`${perimeter} ${perimeter}`}
      animatedProps={props}
    />
  );
}

export function WelcomeLayout({ step }: { step: InfoStep }) {
  return (
    <View style={styles.welcome}>
      <TrackWelcome />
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

/**
 * A short numbered sequence (how it works), drawn as lanes: a lane line above each, the number large like a
 * lane number. The numbers carry the order, so they stay. Each lane slides in after the one before.
 */
export function NumberedItems({ items }: { items: Item[] }) {
  const t = useTheme();
  return (
    <View>
      {items.map((item, i) => (
        <Animated.View
          key={item.title}
          entering={FadeInRight.delay(motion.duration.base + i * 110).springify().damping(motion.spring.settle.damping + 6)}
          style={[styles.lane, { borderTopColor: t.color.border }]}
        >
          <T variant="display" tone="textMuted" numeric style={styles.laneNumber}>
            {i + 1}
          </T>
          <View style={styles.itemText}>
            <T variant="heading">{item.title}</T>
            <T variant="small" tone="textMuted">
              {item.body}
            </T>
          </View>
        </Animated.View>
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
      {/* The plan on one card, hairlines between rows, like every list (2026-12-10). */}
      <View style={[styles.planLanes, { backgroundColor: t.color.surface }]}>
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
            <T variant="heading">{row.value}</T>
          </View>
        ))}
      </View>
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
          <View style={[styles.dot, { backgroundColor: t.color.accentText }]} />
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
  welcome: { flexGrow: 1, justifyContent: "center", gap: space.xxl, paddingBottom: space.lg },
  gapNumber: { fontSize: 72, lineHeight: 76, letterSpacing: -0.5 },
  figure: { gap: space.xxs },
  items: { gap: space.lg },
  item: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  lane: { flexDirection: "row", gap: space.md, alignItems: "flex-start", borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: space.md },
  laneNumber: { width: 36, fontSize: 40, lineHeight: 42 },
  dot: { width: space.sm, height: space.sm, borderRadius: radius.pill, marginTop: space.sm, marginHorizontal: space.sm + space.xs },
  itemText: { flex: 1, gap: space.xxs },
  planLanes: { borderRadius: radius.card, borderCurve: "continuous", paddingHorizontal: space.md },
  planRow: { gap: space.xxs, paddingVertical: space.sm + space.xs },
});
