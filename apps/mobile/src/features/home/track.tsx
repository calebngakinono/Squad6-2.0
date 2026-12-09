import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type TextStyle } from "react-native";
import Animated, { Easing, FadeInLeft, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Rect } from "react-native-svg";
import { useCountUp } from "@/components/count-up";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { fontFaces, minTouch, space } from "@/theme/tokens";
import { SEASON_WEEKS, type Lane } from "./track-view";

// Home's track: the oval, the lanes and the action bar. Colours come from the theme through useInk(), so the
// same pieces draw in chalk on the floodlit header (inside <Field>) and in ink or chalk on the everyday ground
// below it. Sizes follow the phone's text size, capped where a figure would break the layout.

/** The track's colours for wherever it is drawn: on the floodlit field the lines are chalk paint. */
export function useInk() {
  const { color: c, mode } = useTheme();
  const field = mode === "field";
  return {
    chalk: c.text,
    chalkMuted: c.textMuted,
    you: c.accentText,
    line: field ? "rgba(230, 228, 224, 0.78)" : c.borderStrong,
    lineFaint: field ? "rgba(230, 228, 224, 0.14)" : c.border,
    pressed: c.surfacePressed,
    infield: c.board,
    bar: c.accent,
    barPressed: c.accentPressed,
    onBar: c.onAccent,
  };
}

const condensed = (weight: "700" | "800", fontsLoaded: boolean): TextStyle =>
  fontsLoaded ? { fontFamily: fontFaces.display[weight] } : { fontWeight: weight === "800" ? "900" : "800" };

/** Chalk text in one of the track's voices. */
export function Chalk({
  voice,
  muted = false,
  you = false,
  style,
  children,
  ...rest
}: {
  voice: "headline" | "figure" | "stat" | "lane" | "label" | "body" | "small";
  muted?: boolean;
  you?: boolean;
  style?: TextStyle;
  children: ReactNode;
  numberOfLines?: number;
  accessibilityRole?: "header";
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const ink = useInk();
  const v: Record<typeof voice, TextStyle> = {
    headline: { ...condensed("800", t.fontsLoaded), fontSize: 54, lineHeight: 52, letterSpacing: -0.4, textTransform: "uppercase" },
    figure: { ...condensed("800", t.fontsLoaded), fontSize: 64, lineHeight: 66, letterSpacing: -0.6, fontVariant: ["tabular-nums"] },
    stat: { ...condensed("800", t.fontsLoaded), fontSize: 30, lineHeight: 32, fontVariant: ["tabular-nums"] },
    lane: { ...condensed("800", t.fontsLoaded), fontSize: 22, lineHeight: 26, fontVariant: ["tabular-nums"] },
    label: { ...condensed("700", t.fontsLoaded), fontSize: 15, lineHeight: 18, letterSpacing: 0.8, textTransform: "uppercase" },
    body: { ...t.text("body") },
    small: { ...t.text("small") },
  };
  const max = voice === "headline" || voice === "figure" ? 1.25 : voice === "stat" || voice === "lane" ? 1.4 : undefined;
  return (
    <Text maxFontSizeMultiplier={max} style={[v[voice], { color: you ? ink.you : muted ? ink.chalkMuted : ink.chalk }, style]} {...rest}>
      {children}
    </Text>
  );
}

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/**
 * The season as a lap of the track: the white run is how far through the year the season is (week of 52),
 * the faded rest is still to come; season points sit in the infield. Tapping it opens my season.
 */
export function SeasonOval({ width, week, points, caption, onPress }: { width: number; week: number; points: string; caption: string; onPress?: () => void }) {
  const ink = useInk();
  const reduced = useReducedMotion();
  const height = Math.round(width * 0.56);
  const stroke = 14;
  const inset = stroke / 2;
  const w = width - stroke;
  const h = height - stroke;
  const perimeter = 2 * (w - h) + Math.PI * h;
  const share = Math.min(1, week / SEASON_WEEKS);
  const run = useSharedValue(reduced ? share : 0);
  useEffect(() => {
    run.value = reduced ? share : withDelay(180, withTiming(share, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [share, reduced, run]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: perimeter * (1 - run.value) }));
  const shown = useCountUp(points);

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${points} season points. Week ${week} of ${SEASON_WEEKS} of the season.`}
      accessibilityHint={onPress ? "Opens your season and workouts" : undefined}
      onPress={onPress}
      style={{ width, height }}
    >
      <Svg width={width} height={height}>
        <Rect x={inset} y={inset} width={w} height={h} rx={h / 2} fill="none" stroke={ink.lineFaint} strokeWidth={stroke} />
        <AnimatedRect
          x={inset}
          y={inset}
          width={w}
          height={h}
          rx={h / 2}
          fill="none"
          stroke={ink.chalk}
          strokeWidth={stroke}
          strokeDasharray={`${perimeter} ${perimeter}`}
          animatedProps={props}
        />
        <Rect x={stroke * 1.9} y={stroke * 1.9} width={width - stroke * 3.8} height={height - stroke * 3.8} rx={(height - stroke * 3.8) / 2} fill={ink.infield} />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.ovalCenter}>
          <Chalk voice="figure">{shown}</Chalk>
          <Chalk voice="small" muted style={styles.center}>
            {caption}
          </Chalk>
        </View>
      </View>
    </Pressable>
  );
}

/** A ruled row of two or three figures, each with what it counts under it. */
export function StatRule({ items }: { items: { value: string; label: string; onPress?: () => void }[] }) {
  const ink = useInk();
  return (
    <View style={[styles.rule, { borderTopColor: ink.line }]}>
      {items.map((it, i) => (
        <Pressable
          key={it.label}
          accessibilityRole={it.onPress ? "button" : undefined}
          accessibilityLabel={`${it.value}, ${it.label}`}
          onPress={it.onPress}
          style={[styles.stat, i > 0 && { borderLeftWidth: 2, borderLeftColor: ink.line, paddingLeft: space.md }]}
        >
          <Chalk voice="stat">{it.value}</Chalk>
          <Chalk voice="small" muted numberOfLines={2}>
            {it.label}
          </Chalk>
        </Pressable>
      ))}
    </View>
  );
}

/** The squad's week as lanes: number, name, one segment per goal day, the goal line at the end. */
export function Lanes({ lanes, onLane, onOpenLane }: { lanes: Lane[]; onLane: (lane: Extract<Lane, { kind: "athlete" }>) => void; onOpenLane?: () => void }) {
  const ink = useInk();
  return (
    <View style={[styles.lanes, { borderBottomColor: ink.line }]}>
      {lanes.map((lane) =>
        lane.kind === "open" ? (
          <Pressable
            key={lane.key}
            accessibilityRole={onOpenLane ? "button" : undefined}
            accessibilityLabel={`Lane ${lane.number}, open`}
            accessibilityHint={onOpenLane ? "Invite someone to your squad" : undefined}
            onPress={onOpenLane}
            style={({ pressed }) => [styles.lane, { borderTopColor: ink.line }, pressed && { backgroundColor: ink.pressed }]}
          >
            <Chalk voice="lane" muted style={styles.laneNumber}>
              {lane.number}
            </Chalk>
            <Chalk voice="label" muted>
              {onOpenLane ? "Open lane · invite" : "Open lane"}
            </Chalk>
          </Pressable>
        ) : (
          <Pressable
            key={lane.key}
            accessibilityRole="button"
            accessibilityLabel={lane.spoken}
            onPress={() => onLane(lane)}
            style={({ pressed }) => [styles.lane, { borderTopColor: ink.line }, pressed && { backgroundColor: ink.pressed }]}
          >
            <Chalk voice="lane" you={lane.isMe} style={styles.laneNumber}>
              {lane.number}
            </Chalk>
            <Chalk voice="label" you={lane.isMe} numberOfLines={1} style={styles.laneName}>
              {lane.name}
            </Chalk>
            <View style={styles.segments}>
              {Array.from({ length: lane.segments }, (_, i) => (
                <View key={i} style={[styles.segment, { backgroundColor: ink.lineFaint }]}>
                  {/* Days trained fill in one after another down the lanes, like runners off the blocks. */}
                  {i < lane.days ? (
                    <Animated.View
                      entering={FadeInLeft.delay(300 + lane.number * 90 + i * 70).duration(260)}
                      style={[StyleSheet.absoluteFill, styles.segmentFill, { backgroundColor: lane.isMe ? ink.you : ink.chalk }]}
                    />
                  ) : null}
                </View>
              ))}
              <View style={[styles.goalLine, { backgroundColor: lane.goal !== null ? ink.chalk : "transparent" }]} />
            </View>
            <Chalk voice="label" you={lane.isMe} muted={!lane.isMe} style={styles.laneCount}>
              {lane.label}
            </Chalk>
          </Pressable>
        ),
      )}
    </View>
  );
}

/** A heading on the floodlit field: condensed caps, with an optional action on the right. */
export function TrackHeading({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={styles.heading}>
      <Chalk voice="label" accessibilityRole="header" style={styles.headingText}>
        {title}
      </Chalk>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12}>
          <Chalk voice="small" muted>
            {action.label}
          </Chalk>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * The one way to start training, in thumb reach: a white bar with the action in condensed caps, and a
 * square beside it for any other workout.
 */
export function TrackAction({ label, hint, onPress, other }: { label: string; hint?: string; onPress: () => void; other?: () => void }) {
  const t = useTheme();
  const ink = useInk();
  const [pressing, setPressing] = useState(false);
  return (
    <View style={styles.actionRow}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        onPressIn={() => setPressing(true)}
        onPressOut={() => setPressing(false)}
        onPress={() => {
          haptic.tap();
          onPress();
        }}
        style={[styles.action, { backgroundColor: pressing ? ink.barPressed : ink.bar }]}
      >
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[condensed("800", t.fontsLoaded), styles.actionText, { color: ink.onBar }]}>
          {label}
        </Text>
        <Icon name="arrow.right" size={22} color={ink.onBar} />
      </PressScale>
      {other ? (
        <PressScale accessibilityRole="button" accessibilityLabel="Other workout" onPress={other} style={[styles.other, { borderColor: ink.line }]}>
          <Icon name="plus" size={22} color={ink.chalk} />
        </PressScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ovalCenter: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xl },
  center: { textAlign: "center" },
  rule: { flexDirection: "row", borderTopWidth: 2, paddingTop: space.sm },
  stat: { flex: 1, gap: 2, minHeight: minTouch },
  lanes: { borderBottomWidth: 2 },
  lane: { flexDirection: "row", alignItems: "center", minHeight: 48, borderTopWidth: 2, gap: space.sm },
  laneNumber: { width: 26 },
  laneName: { width: 78 },
  segments: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4 },
  segment: { flex: 1, height: 12, borderRadius: 2, overflow: "hidden" },
  segmentFill: { borderRadius: 2 },
  goalLine: { width: 3, height: 26, marginLeft: 4 },
  laneCount: { width: 52, textAlign: "right" },
  heading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  headingText: { fontSize: 17, lineHeight: 20 },
  actionRow: { flexDirection: "row", gap: space.sm },
  action: { flex: 1, height: 58, borderRadius: 14, borderCurve: "continuous", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg },
  actionText: { fontSize: 22, lineHeight: 26, letterSpacing: 0.3, textTransform: "uppercase", flexShrink: 1 },
  other: { width: 58, height: 58, borderRadius: 14, borderCurve: "continuous", borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
