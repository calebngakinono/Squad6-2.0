import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Avatar } from "@/components/avatar";
import { T } from "@/components/screen-text";
import { Field, useTheme } from "@/theme/theme";
import { layout, medal, motion, radius, space } from "@/theme/tokens";

export type PodiumEntry = { key: string; rank: number; name: string; points: string; mine: boolean; subtitle?: string; avatarPath?: string | null; avatarKind?: "person" | "squad"; onPress?: () => void };

const HEIGHTS: Record<number, number> = { 1: 112, 2: 84, 3: 64 };

type Rank = keyof typeof medal;

// The top three of a leaderboard, set on the floodlit field edge to edge: second, first, third, each with an
// avatar ringed in its metal, name and points over a step in brushed gold, silver or bronze whose height
// shows the place. The steps rise in, first place last, and a chalk lane line closes the block. Ranks and
// points come straight from the server's standings.
export function Podium({ entries, title }: { entries: PodiumEntry[]; title?: string }) {
  return (
    <Field>
      <PodiumField entries={entries} title={title} />
    </Field>
  );
}

// Inside <Field>, so every colour read here is the field's.
function PodiumField({ entries, title }: { entries: PodiumEntry[]; title?: string }) {
  const t = useTheme();
  const byRank = [2, 1, 3].map((r) => entries.find((e) => e.rank === r)).filter((e): e is PodiumEntry => !!e);
  return (
    <View style={[styles.field, { backgroundColor: t.color.background }]}>
      {title ? (
        <T variant="heading" tone="textMuted" accessibilityRole="header">
          {title}
        </T>
      ) : null}
      <View style={styles.row}>
      {byRank.map((e, i) => {
        const m = medal[e.rank as Rank];
        return (
          <Animated.View
            key={e.key}
            entering={FadeInUp.springify().damping(motion.spring.settle.damping + 4).delay(e.rank === 1 ? motion.duration.slow : i * motion.stagger)}
            style={styles.place}
          >
            <Pressable
              accessible
              accessibilityRole={e.onPress ? "button" : undefined}
              accessibilityLabel={`${m.name}, rank ${e.rank}, ${e.name}${e.mine ? ", you" : ""}${e.subtitle ? `, ${e.subtitle}` : ""}, ${e.points} points`}
              disabled={!e.onPress}
              onPress={e.onPress}
              style={styles.placeInner}
            >
            <Avatar
              name={e.name}
              path={e.avatarPath}
              kind={e.avatarKind}
              size={e.rank === 1 ? 64 : 52}
              tone={e.mine ? "accent" : "raised"}
              ringColor={m.mid}
              ringWidth={e.rank === 1 ? 3 : 2.5}
              reportable={!e.mine && !e.onPress}
            />
            <T variant="action" numberOfLines={1} align="center" tone={e.mine ? "accent" : "text"}>
              {e.name}
            </T>
            <T variant="metric" tone={e.mine ? "accent" : "text"} numeric numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {e.points}
            </T>
            <MetalStep rank={e.rank as Rank} />
            </Pressable>
          </Animated.View>
        );
      })}
      </View>
      <View style={[styles.lane, { backgroundColor: t.color.borderStrong }]} />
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
        <T variant="display" numeric style={{ color: m.ink }} maxFontSizeMultiplier={1.2}>
          {String(rank)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Edge to edge: the screen's gutter is undone, then put back inside.
  field: { marginHorizontal: -layout.gutter, paddingHorizontal: layout.gutter, paddingTop: space.lg, gap: space.md },
  lane: { height: 2, marginHorizontal: -layout.gutter },
  row: { flexDirection: "row", alignItems: "flex-end", gap: space.sm },
  place: { flex: 1 },
  placeInner: { flex: 1, alignItems: "center", gap: space.xs },
  step: {
    alignSelf: "stretch",
    marginTop: space.xs,
    borderTopLeftRadius: radius.field,
    borderTopRightRadius: radius.field,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderCurve: "continuous",
  },
  // The shadow sits on the outer view; this one clips the gradient to the rounded corners.
  clip: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    paddingTop: space.sm,
    borderTopLeftRadius: radius.field,
    borderTopRightRadius: radius.field,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderCurve: "continuous",
  },
  edge: { position: "absolute", top: 0, left: space.md, right: space.md, height: StyleSheet.hairlineWidth * 2, borderRadius: 1 },
});
