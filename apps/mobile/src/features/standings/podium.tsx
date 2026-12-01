import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { T } from "@/components/screen-text";
import { initials } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { medal, motion, radius, space } from "@/theme/tokens";

export type PodiumEntry = { key: string; rank: number; name: string; points: string; mine: boolean; subtitle?: string };

const HEIGHTS: Record<number, number> = { 1: 112, 2: 84, 3: 64 };

type Rank = keyof typeof medal;

// The top three of a leaderboard as a podium: second, first, third, each with an avatar ringed in its
// metal, name and points over a rounded step in brushed gold, silver or bronze whose height shows the
// place. The steps rise in, first place last. Ranks and points come straight from the server's standings.
export function Podium({ entries }: { entries: PodiumEntry[] }) {
  const t = useTheme();
  const byRank = [2, 1, 3].map((r) => entries.find((e) => e.rank === r)).filter((e): e is PodiumEntry => !!e);
  return (
    <View style={styles.row}>
      {byRank.map((e, i) => {
        const m = medal[e.rank as Rank];
        return (
          <Animated.View
            key={e.key}
            entering={FadeInUp.springify().damping(motion.spring.settle.damping + 4).delay(e.rank === 1 ? motion.duration.slow : i * motion.stagger)}
            style={styles.place}
            accessible
            accessibilityLabel={`${m.name}, rank ${e.rank}, ${e.name}${e.mine ? ", you" : ""}${e.subtitle ? `, ${e.subtitle}` : ""}, ${e.points} points`}
          >
            <View
              style={[
                styles.avatar,
                e.rank === 1 && styles.avatarFirst,
                { borderColor: m.mid, backgroundColor: e.mine ? t.color.accent : t.color.surfaceRaised },
              ]}
            >
              <T variant="label" tone={e.mine ? "onAccent" : "text"} maxFontSizeMultiplier={1.3}>
                {initials(e.name)}
              </T>
            </View>
            <T variant="label" numberOfLines={1} align="center">
              {e.name}
            </T>
            <T variant="caption" tone="accent" numeric numberOfLines={1}>
              {`${e.points} pts`}
            </T>
            <MetalStep rank={e.rank as Rank} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** One podium step in brushed metal: a vertical gradient, a soft diagonal sheen and a light top edge. */
function MetalStep({ rank }: { rank: Rank }) {
  const m = medal[rank];
  return (
    <View style={[styles.step, { height: HEIGHTS[rank], boxShadow: m.glow }]}>
      <View style={styles.clip}>
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <LinearGradient id={`metal-${rank}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={m.top} />
              <Stop offset="0.45" stopColor={m.mid} />
              <Stop offset="1" stopColor={m.deep} />
            </LinearGradient>
            {/* A faint band of light across the face, like brushed metal catching it. */}
            <LinearGradient id={`sheen-${rank}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0.2" stopColor="#FFFFFF" stopOpacity="0" />
              <Stop offset="0.42" stopColor="#FFFFFF" stopOpacity="0.22" />
              <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#metal-${rank})`} />
          <Rect width="100%" height="100%" fill={`url(#sheen-${rank})`} />
        </Svg>
        <View style={[styles.edge, { backgroundColor: m.edge }]} />
        <T variant="metric" numeric style={{ color: m.ink }} maxFontSizeMultiplier={1.2}>
          {String(rank)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: space.sm, paddingTop: space.md },
  place: { flex: 1, alignItems: "center", gap: space.xs },
  avatar: { width: 52, height: 52, borderRadius: radius.pill, borderWidth: 2.5, alignItems: "center", justifyContent: "center" },
  avatarFirst: { width: 64, height: 64, borderWidth: 3 },
  step: {
    alignSelf: "stretch",
    marginTop: space.xs,
    borderTopLeftRadius: radius.tile,
    borderTopRightRadius: radius.tile,
    borderBottomLeftRadius: space.sm,
    borderBottomRightRadius: space.sm,
    borderCurve: "continuous",
  },
  // The shadow sits on the outer view; this one clips the gradient to the rounded corners.
  clip: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    paddingTop: space.sm,
    borderTopLeftRadius: radius.tile,
    borderTopRightRadius: radius.tile,
    borderBottomLeftRadius: space.sm,
    borderBottomRightRadius: space.sm,
    borderCurve: "continuous",
  },
  edge: { position: "absolute", top: 0, left: space.md, right: space.md, height: StyleSheet.hairlineWidth * 2, borderRadius: 1 },
});
