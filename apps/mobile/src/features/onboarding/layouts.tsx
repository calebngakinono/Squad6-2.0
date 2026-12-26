import type { Answers, OnboardingStep } from "@squad-six/shared";
import { cityLabel, nextPeriod } from "@squad-six/shared";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, LinearTransition } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useCountUp } from "@/components/count-up";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { Progress } from "@/components/progress";
import { T } from "@/components/screen-text";
import { SQUAD_SIZE } from "@/features/goals/view";
import { loadCity } from "@/features/cities/api";
import { currentSeason } from "@/lib/today";
import { seasonPrint } from "@/theme/seasons";
import { useTheme } from "@/theme/theme";
import { borderWidth, minTouch, motion, radius, size, space } from "@/theme/tokens";
import { gapView, planView, sentences, weekMarks, type PlanRow } from "./view";

type InfoStep = Extract<OnboardingStep, { type: "info" }>;
type Item = { title: string; body: string };

// The screens of the onboarding that are not plain questions. Copy comes from the flow config;
// numbers come only from the person's own answers.

/** Back and step progress, at the top of every screen between the welcome and the closing one. */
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

/** A question and what it's for. */
export function StepHeading({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.heading}>
      <T variant="title" accessibilityRole="header">
        {title}
      </T>
      {body ? <T tone="textSecondary">{body}</T> : null}
    </View>
  );
}

/** Something to take in, not to answer: said in the voice of the day's workout, a sentence at a time. */
export function Statement({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.heading}>
      <T variant="workoutTitle" accessibilityRole="header">
        {title}
      </T>
      {sentences(body).map((line) => (
        <T key={line} tone="textSecondary">
          {line}
        </T>
      ))}
    </View>
  );
}

/** The welcome: five teammates arrive under the mountains, and the last place is yours. */
export function WelcomeLayout({ step }: { step: InfoStep }) {
  return (
    <View style={styles.block}>
      <Seats />
      <Statement title={step.title} body={step.body} />
    </View>
  );
}

// Nobody in particular: no names, numbers or pictures, so it cannot be mistaken for a real squad.
function Seats() {
  const t = useTheme();
  return (
    <View style={styles.seats} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: SQUAD_SIZE }, (_, i) => {
        const you = i === SQUAD_SIZE - 1;
        const arrives = motion.duration.count + i * SEAT_STAGGER + (you ? SEAT_STAGGER : 0);
        return (
          <Animated.View
            key={i}
            entering={FadeIn.delay(arrives).duration(motion.duration.reveal)}
            style={[styles.seat, you ? { backgroundColor: t.color.accentSoft, borderColor: t.color.accentText } : { backgroundColor: t.color.surfaceRaised, borderColor: t.color.surfaceRaised }]}
          >
            {you ? (
              <T variant="label" tone="accent" maxFontSizeMultiplier={1.2}>
                You
              </T>
            ) : (
              <Icon name="person.fill" size={size.icon.navigation} color={t.color.textMuted} />
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

const SEAT_STAGGER = 110;

/** What their goal and their week today add up to over a year, drawn workout by workout. */
export function GapLayout({ step, answers }: { step: InfoStep; answers: Answers }) {
  const v = gapView(step, answers);
  return (
    <View style={styles.block}>
      <View>
        <T variant="title" accessibilityRole="header">
          {v.title}
        </T>
        {v.number !== null ? <GapNumber value={v.number.toLocaleString("en-US")} unit={v.unit} /> : null}
      </View>
      {v.week ? <Year week={v.week} /> : null}
      {v.body ? <T tone="textSecondary">{v.body}</T> : null}
    </View>
  );
}

/** The person's own number, counting up. */
function GapNumber({ value, unit }: { value: string; unit: string }) {
  const shown = useCountUp(value);
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${value} ${unit}`}>
      <T variant="display" tone="accent" numeric style={styles.gapNumber} maxFontSizeMultiplier={1.15}>
        {shown}
      </T>
      <T variant="heading" style={styles.unit}>
        {unit}
      </T>
    </View>
  );
}

const WEEKS = 13;
const YEAR_HEIGHT = 168;

/** The year from now in its four seasons. A line is a week, a mark a workout: grey for what they do now, mint for the rest of their goal. */
function Year({ week }: { week: { goal: number; done: number } }) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const seasons = useMemo(() => {
    const list = [currentSeason()];
    while (list.length < 4) list.push(nextPeriod(list[list.length - 1]));
    return list.map((p) => seasonPrint(p.id));
  }, []);
  const column = (width - space.md * (seasons.length - 1)) / seasons.length;
  const marks = width ? weekMarks({ ...week, weeks: WEEKS, width: column, height: YEAR_HEIGHT }) : null;
  const missing = week.goal - week.done;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={styles.year}
      accessible
      accessibilityLabel={`A year at ${week.goal} a week. ${missing ? `You do ${week.done} of them now, ${missing} are missing.` : "You do all of them now."}`}
    >
      {seasons.map((s, i) => (
        <View key={s.period.id} style={[styles.season, { width: Math.max(0, column) }]}>
          <T variant="caption" style={[styles.seasonName, { color: s.accent }]} maxFontSizeMultiplier={1.3} numberOfLines={1}>
            {s.season}
          </T>
          {marks ? (
            <View style={{ height: YEAR_HEIGHT }}>
              {week.done > 0 ? (
                <Svg width={column} height={YEAR_HEIGHT} style={StyleSheet.absoluteFill}>
                  <Path d={marks.done} fill={missing ? t.color.borderStrong : t.color.accentText} />
                </Svg>
              ) : null}
              {missing > 0 ? (
                <Animated.View entering={FadeIn.delay(motion.duration.base + i * YEAR_STAGGER).duration(motion.duration.reveal)} style={StyleSheet.absoluteFill}>
                  <Svg width={column} height={YEAR_HEIGHT}>
                    <Path d={marks.missing} fill={t.color.accentText} />
                  </Svg>
                </Animated.View>
              ) : null}
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const YEAR_STAGGER = 130;

/** A few points to read, a hairline between them. */
export function Points({ items }: { items: Item[] }) {
  const t = useTheme();
  return (
    <View>
      {items.map((item, i) => (
        <View key={item.title} style={[styles.point, i > 0 && [styles.ruled, { borderTopColor: t.color.border }]]}>
          <T variant="headline">{item.title}</T>
          <T variant="small" tone="textMuted">
            {item.body}
          </T>
        </View>
      ))}
    </View>
  );
}

/** More points than one screen holds: every title in sight, one explained at a time. */
export function OneAtATime({ items }: { items: Item[] }) {
  const t = useTheme();
  const [open, setOpen] = useState(0);
  return (
    <View style={styles.openers}>
      {items.map((item, i) => {
        const expanded = i === open;
        return (
          <Animated.View
            key={item.title}
            layout={LinearTransition.duration(motion.duration.base).easing(Easing.out(Easing.cubic))}
            style={i > 0 && [styles.ruled, { borderTopColor: t.color.border }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setOpen(i)}
              style={({ pressed }) => [styles.opener, pressed && !expanded && { backgroundColor: t.color.surfacePressed }]}
            >
              <T variant="headline" tone={expanded ? "text" : "textSecondary"} style={styles.progress}>
                {item.title}
              </T>
              {expanded ? null : <Icon name="plus" size={size.icon.detail} color={t.color.textMuted} />}
            </Pressable>
            {expanded ? (
              <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={styles.opened}>
                <T variant="small" tone="textMuted">
                  {item.body}
                </T>
              </Animated.View>
            ) : null}
          </Animated.View>
        );
      })}
    </View>
  );
}

/**
 * A short numbered sequence (the days of a program), drawn as lanes: a lane line above each, the number large like a
 * lane number. The numbers carry the order, so they stay. Each lane fades in after the one before.
 */
export function NumberedItems({ items }: { items: Item[] }) {
  const t = useTheme();
  return (
    <View>
      {items.map((item, i) => (
        <Animated.View
          key={item.title}
          entering={FadeIn.delay(motion.duration.base + i * motion.stagger).duration(motion.duration.base)}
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

/** What the person chose, one line each with a small picture of it. */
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
  const goal = answers[step.params.goal];
  return (
    <View style={styles.block}>
      <Statement title={v.title} body={step.body} />
      <View>
        {v.rows.map((row) => (
          <View key={row.kind} style={[styles.planRow, { borderTopColor: t.color.border }]} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
            <View style={styles.itemText}>
              <T variant="caption" tone="textMuted">
                {row.label}
              </T>
              <T variant="headline">{row.value}</T>
            </View>
            {PICTURES[row.kind]?.(typeof goal === "number" ? goal : 0)}
          </View>
        ))}
      </View>
    </View>
  );
}

const PICTURES: Partial<Record<PlanRow["kind"], (goal: number) => ReactNode>> = {
  goal: (goal) => <Marks total={7} mine={goal} shape="day" />,
  squad: () => <Marks total={SQUAD_SIZE} mine={1} shape="seat" />,
  season: () => <SeasonMark />,
};

/** A row of small marks with the first ones in mint: days of the week, or places in a squad. */
function Marks({ total, mine, shape }: { total: number; mine: number; shape: "day" | "seat" }) {
  const t = useTheme();
  return (
    <View style={styles.marks}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            shape === "day" ? styles.dayMark : styles.seatMark,
            i < mine
              ? { backgroundColor: t.color.accentText, borderColor: t.color.accentText }
              : shape === "day"
                ? { backgroundColor: t.color.track }
                : { borderColor: t.color.borderStrong, borderStyle: "dashed" },
          ]}
        />
      ))}
    </View>
  );
}

function SeasonMark() {
  const print = seasonPrint(currentSeason().id);
  return <Icon name={print.icon} size={size.icon.navigation} color={print.accent} />;
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch },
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
  heading: { gap: space.sm },
  block: { gap: space.lg },
  seats: { flexDirection: "row", justifyContent: "space-between" },
  seat: { width: size.avatar.member, height: size.avatar.member, borderRadius: radius.pill, borderWidth: borderWidth.thick, alignItems: "center", justifyContent: "center" },
  figure: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", columnGap: space.inset },
  // Tabular figures carry some air on their left; the first one lines up with the words.
  gapNumber: { fontSize: 112, lineHeight: 112, letterSpacing: -2, marginLeft: -space.xs },
  unit: { paddingBottom: space.md },
  year: { flexDirection: "row", gap: space.md },
  season: { gap: space.sm },
  seasonName: { textTransform: "capitalize" },
  point: { gap: space.xxs, paddingBottom: space.inset },
  ruled: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.inset },
  // The first row's own height already keeps it clear of the heading.
  openers: { marginTop: -space.inset },
  opener: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch, paddingVertical: space.sm },
  opened: { paddingBottom: space.md },
  lane: { flexDirection: "row", gap: space.md, alignItems: "flex-start", borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: space.md },
  laneNumber: { width: 36, fontSize: 40, lineHeight: 42 },
  itemText: { flex: 1, gap: space.xxs },
  planRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.inset, borderTopWidth: StyleSheet.hairlineWidth },
  marks: { flexDirection: "row", gap: space.xs },
  dayMark: { width: 8, height: 24, borderRadius: 3 },
  seatMark: { width: 16, height: 16, borderRadius: radius.pill, borderWidth: borderWidth.thin },
});
