import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { initials } from "@/features/goals/view";
import { elevationStyle, useTheme } from "@/theme/theme";
import { motion, radius, space } from "@/theme/tokens";

export type PodiumEntry = { key: string; rank: number; name: string; points: string; mine: boolean; subtitle?: string };

const HEIGHTS: Record<number, number> = { 1: 112, 2: 84, 3: 64 };

// The top three of a leaderboard as a podium: second, first, third, each with an avatar, name and points
// over a rounded step whose height shows the place. The steps rise in, first place last. Ranks and
// points come straight from the server's standings.
export function Podium({ entries }: { entries: PodiumEntry[] }) {
  const t = useTheme();
  const byRank = [2, 1, 3].map((r) => entries.find((e) => e.rank === r)).filter((e): e is PodiumEntry => !!e);
  return (
    <View style={styles.row}>
      {byRank.map((e, i) => (
        <Animated.View
          key={e.key}
          entering={FadeInUp.springify().damping(motion.spring.settle.damping + 4).delay(e.rank === 1 ? motion.duration.slow : i * motion.stagger)}
          style={styles.place}
          accessible
          accessibilityLabel={`Rank ${e.rank}, ${e.name}${e.mine ? ", you" : ""}${e.subtitle ? `, ${e.subtitle}` : ""}, ${e.points} points`}
        >
          <View style={[styles.avatar, e.rank === 1 && styles.avatarFirst, { backgroundColor: e.mine || e.rank === 1 ? t.color.accent : t.color.surfaceRaised }]}>
            <T variant="label" tone={e.mine || e.rank === 1 ? "onAccent" : "text"} maxFontSizeMultiplier={1.3}>
              {initials(e.name)}
            </T>
          </View>
          <T variant="label" numberOfLines={1} align="center">
            {e.name}
          </T>
          <T variant="caption" tone="accent" numeric numberOfLines={1}>
            {`${e.points} pts`}
          </T>
          <View
            style={[
              styles.step,
              { height: HEIGHTS[e.rank], backgroundColor: e.rank === 1 ? t.color.board : t.color.surface },
              e.rank === 1 ? elevationStyle(t.elevation.glow, t.color) : elevationStyle(t.elevation.raised, t.color),
            ]}
          >
            <T variant="metric" tone={e.rank === 1 ? "onBoard" : "textMuted"} numeric>
              {String(e.rank)}
            </T>
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: space.sm, paddingTop: space.md },
  place: { flex: 1, alignItems: "center", gap: space.xs },
  avatar: { width: 52, height: 52, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  avatarFirst: { width: 64, height: 64 },
  step: { alignSelf: "stretch", borderTopLeftRadius: radius.tile, borderTopRightRadius: radius.tile, borderBottomLeftRadius: space.sm, borderBottomRightRadius: space.sm, alignItems: "center", paddingTop: space.sm, marginTop: space.xs },
});
