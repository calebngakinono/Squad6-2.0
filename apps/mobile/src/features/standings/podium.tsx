import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Avatar } from "@/components/avatar";
import { landing } from "@/components/enter";
import { T } from "@/components/screen-text";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { medal, motion, radius, space } from "@/theme/tokens";

export type PodiumEntry = { key: string; rank: number; name: string; points: string; mine: boolean; subtitle?: string; avatarPath?: string | null; /** A squad's shield instead of a round picture; `key` is its id. */ squad?: boolean; onPress?: () => void };

// Front-face heights. The gaps between them are what make it read as a podium (2026-12-15: the old 112/84/64
// steps, spaced apart, looked like three tiles).
const HEIGHTS: Record<number, number> = { 1: 132, 2: 92, 3: 64 };
/** The lit top surface of each step, seen from slightly above. */
const TREAD = 10;

type Rank = keyof typeof medal;

// The top three of a leaderboard on the screen's own ground (2026-12-10: no black panel in light mode):
// second, first, third, each with an avatar ringed in its metal, the name in plain type over up to two
// lines (never cut to "DEMO · RED R…"), the points, and a step in brushed gold, silver or bronze whose
// height shows the place. The three steps stand side by side with no gap, as one stepped block with a lit
// top on each step and only the block's outer corners rounded, like a real podium. The steps rise in,
// first place last. Ranks and points come from the server.
export function Podium({ entries, title }: { entries: PodiumEntry[]; title?: string }) {
  const byRank = [2, 1, 3].map((r) => entries.find((e) => e.rank === r)).filter((e): e is PodiumEntry => !!e);
  return (
    <View style={styles.field}>
      {title ? (
        <T variant="heading" accessibilityRole="header">
          {title}
        </T>
      ) : null}
      <View style={styles.row}>
      {byRank.map((e, i) => {
        const m = medal[e.rank as Rank];
        return (
          <Animated.View
            key={e.key}
            entering={landing(FadeInUp).delay(e.rank === 1 ? motion.duration.slow : i * motion.stagger)}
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
            {e.squad ? <SquadAvatar squadId={e.key} name={e.name} size={e.rank === 1 ? 72 : 58} /> : <Avatar
              name={e.name}
              path={e.avatarPath}
              size={e.rank === 1 ? 64 : 52}
              tone={e.mine ? "accent" : "raised"}
              ringColor={m.mid}
              ringWidth={e.rank === 1 ? 3 : 2.5}
              reportable={!e.mine && !e.onPress}
            />}
            <T variant="label" numberOfLines={2} align="center" tone={e.mine ? "accent" : "text"} style={styles.name}>
              {e.name}
            </T>
            <T variant="metric" tone={e.mine ? "accent" : "text"} numeric numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {e.points}
            </T>
            <MetalStep rank={e.rank as Rank} side={i === 0 ? "left" : i === byRank.length - 1 ? "right" : "middle"} />
            </Pressable>
          </Animated.View>
        );
      })}
      </View>
    </View>
  );
}

/** One podium step in brushed metal: a vertical gradient, a soft diagonal sheen and a light top edge. */
function MetalStep({ rank, side }: { rank: Rank; side: "left" | "middle" | "right" }) {
  const m = medal[rank];
  // Only the block's outer corners are rounded: a side step meets the taller middle one square.
  const corners = {
    borderTopLeftRadius: side === "right" ? 0 : radius.field,
    borderTopRightRadius: side === "left" ? 0 : radius.field,
  };
  return (
    <View style={[styles.step, corners, { height: HEIGHTS[rank] + TREAD, boxShadow: m.glow }]}>
      <View style={[styles.clip, corners]}>
        {/* Wrapped so the gradient fills the whole face: on the padded view itself it stops short of the bottom. */}
        <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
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
        </View>
        {/* The step's top surface, lit from above, with a crisp line where it turns into the front face. */}
        <View style={[styles.tread, { backgroundColor: m.top }]} />
        <View style={[styles.treadEdge, { backgroundColor: m.deep }]} />
        <T variant="display" numeric style={[styles.rank, { color: m.ink }]} maxFontSizeMultiplier={1.2}>
          {String(rank)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.md },
  // Room for two lines on every place, so the names line up across the three.
  // No gap: the steps touch and read as one podium. The names keep their own side padding.
  // Every column is stretched to the row's full height and stacks its contents from the bottom, so the
  // three steps always stand on one floor and only their tops differ (2026-12-15: before, the columns lined
  // up at the top and the steps hung down to different depths).
  row: { flexDirection: "row", alignItems: "stretch" },
  place: { flex: 1, alignSelf: "stretch" },
  placeInner: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: space.xs },
  name: { minHeight: 40, paddingHorizontal: space.xs },
  step: {
    alignSelf: "stretch",
    marginTop: space.xs,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderCurve: "continuous",
  },
  // The shadow sits on the outer view; this one clips the gradient to the rounded corners.
  clip: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    paddingTop: TREAD + space.sm,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderCurve: "continuous",
  },
  tread: { position: "absolute", top: 0, left: 0, right: 0, height: TREAD, opacity: 0.95 },
  treadEdge: { position: "absolute", top: TREAD, left: 0, right: 0, height: StyleSheet.hairlineWidth * 2, opacity: 0.55 },
  rank: { fontSize: 40, lineHeight: 44 },
});
