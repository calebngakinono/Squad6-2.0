import type { ChallengeTier } from "@squad-six/shared";
import { useEffect, useId } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { medal, motion, radius, space } from "@/theme/tokens";
import { tierGoal, tierLabel, tierReached, tierShortGoal } from "./view";

// The pieces of the Challenges screen: a ladder of medals in the podium's metals, progress bars and the
// squad's seats. They only draw what the server reported (my_challenges); nothing here decides a tier.

const METAL: Record<string, keyof typeof medal> = { gold: 1, silver: 2, bronze: 3 };
const MEDAL_SIZE = 56;
const LINE = 3;

/** One medal: brushed metal once reached; before that an empty disc outlined in its own metal, so
 * bronze, silver and gold can be told apart before any is won. */
export function Medal({ tier, reached, size = MEDAL_SIZE }: { tier: string; reached: boolean; size?: number }) {
  const t = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const m = medal[METAL[tier] ?? 1];
  if (!reached) {
    return (
      <View style={[styles.disc, { width: size, height: size, backgroundColor: t.color.surface, borderColor: m.mid }]}>
        <Icon name="medal.fill" size={size * 0.42} color={m.mid} />
      </View>
    );
  }
  return (
    <View style={[styles.disc, styles.metal, { width: size, height: size, boxShadow: m.glow }]}>
      <Svg style={StyleSheet.absoluteFill} width={size} height={size}>
        <Defs>
          <LinearGradient id={`m${id}`} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={m.top} />
            <Stop offset="0.5" stopColor={m.mid} />
            <Stop offset="1" stopColor={m.deep} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill={`url(#m${id})`} stroke={m.edge} strokeWidth={1.5} />
      </Svg>
      <Icon name="medal.fill" size={size * 0.42} color={m.ink} />
    </View>
  );
}

/**
 * Bronze, Silver and Gold side by side on a track, each with its goal and points. The track fills in
 * accent up to the highest level the server reported.
 */
export function MedalLadder({ tiers, reported, goals }: { tiers: ChallengeTier[]; reported: string | null; goals: Parameters<typeof tierGoal>[1] }) {
  const t = useTheme();
  const n = tiers.length;
  const top = tiers.reduce((last, tier, i) => (tierReached(tiers, reported, tier) ? i : last), -1);
  const edge = `${50 / n}%` as const;
  return (
    <View style={styles.ladder}>
      {n > 1 && (
        <View style={[styles.track, { left: edge, right: edge, backgroundColor: t.color.track }]}>
          {top > 0 && <View style={[styles.trackFill, { width: `${(top / (n - 1)) * 100}%`, backgroundColor: t.color.accentText }]} />}
        </View>
      )}
      {tiers.map((tier, i) => {
        const reached = i <= top;
        return (
          <View
            key={tier.tier}
            style={styles.rung}
            accessible
            accessibilityLabel={`${tierLabel(tier.tier)}: ${tierGoal(tier, goals)}, ${tier.points} points${reached ? ", reached" : ""}`}
          >
            <Medal tier={tier.tier} reached={reached} />
            <T variant="label" align="center">
              {tierLabel(tier.tier)}
            </T>
            <T variant="small" tone="textMuted" align="center">
              {tierShortGoal(tier)}
            </T>
            <T variant="caption" tone={reached ? "accent" : "textMuted"} numeric align="center">
              {reached ? `+${tier.points} pts` : `${tier.points} pts`}
            </T>
          </View>
        );
      })}
    </View>
  );
}

/** A rounded bar that grows to `share` (0–1) when it first shows. The caller's text says the numbers. */
export function Bar({ share, label, delay = 0 }: { share: number; label: string; delay?: number }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const target = Math.max(0, Math.min(1, share));
  const shown = useSharedValue(reduced ? target : 0);
  useEffect(() => {
    shown.set(reduced ? target : withDelay(delay, withTiming(target, { duration: motion.duration.count, easing: Easing.out(Easing.cubic) })));
  }, [target, reduced, delay, shown]);
  const fill = useAnimatedStyle(() => ({ width: `${shown.value * 100}%` }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }}
      style={[styles.bar, { backgroundColor: t.color.track }]}
    >
      {/* Teal: this is my progress (teal is "you"). */}
      <Animated.View style={[styles.barFill, { backgroundColor: t.color.accentText }, fill]} />
    </View>
  );
}

/** A labelled bar: "4 of 5 counted workouts" on the left, the level it leads to on the right. */
export function GoalBar({ text, level, share, delay }: { text: string; level: string; share: number; delay?: number }) {
  return (
    <View style={styles.goal}>
      <View style={styles.goalText}>
        <T variant="label" numeric style={styles.grow}>
          {text}
        </T>
        <T variant="caption" tone="textMuted">
          {level}
        </T>
      </View>
      <Bar share={share} label={`${text}, toward ${level}`} delay={delay} />
    </View>
  );
}

/** One circle per squad member when the week started: accent with a tick once they've done their part. */
export function SquadSeats({ seats }: { seats: boolean[] }) {
  const t = useTheme();
  return (
    <View style={styles.seats} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {seats.map((done, i) => (
        <View
          key={i}
          style={[
            styles.seat,
            done ? { backgroundColor: t.color.accentText, borderColor: t.color.accentText } : { borderColor: t.color.borderStrong },
          ]}
        >
          {done && <Icon name="checkmark" size={16} color={t.color.background} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  disc: { borderRadius: radius.pill, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  metal: { borderWidth: 0 },
  ladder: { flexDirection: "row" },
  track: { position: "absolute", top: MEDAL_SIZE / 2 - LINE / 2, height: LINE, borderRadius: radius.pill },
  trackFill: { height: LINE, borderRadius: radius.pill },
  rung: { flex: 1, alignItems: "center", gap: space.xxs },
  bar: { height: 8, borderRadius: radius.pill, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: radius.pill },
  goal: { gap: space.sm },
  goalText: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  grow: { flex: 1 },
  seats: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  seat: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
