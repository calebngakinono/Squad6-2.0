import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { useCountUp } from "@/components/count-up";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { fontFaces, minTouch, radius, space } from "@/theme/tokens";

// Home, 2026-12-09 (second pass, from Caleb's review of the rendered screen): one focal block (today's
// training, on the floodlit black), then the supporting facts at a smaller size (my week, my season, the
// three standings figures), then a short squad glance. Teal (accentText) marks what is mine.

/** At the larger accessibility text sizes, rows stack instead of squeezing side by side. */
const useLargeText = () => useWindowDimensions().fontScale >= 1.35;

// ---------------------------------------------------------------------------------------------------
// Today: the focal block.

export type TodayItem = { key: string; name: string; target: string | null };

type TodayProps = {
  /** "Push", "Ride", "Your first workout". */
  title: string;
  /** One line under the title: where this sits in the plan, or what it repeats. */
  detail: string | null;
  /** The exercises, numbered (gym only). */
  items?: TodayItem[];
  /** "6 exercises · 18 sets · about 55 min". */
  summary?: string | null;
  action: { label: string; hint?: string; onPress: () => void };
  /** Quieter ways in: change today's session, repeat the last one, train something else. */
  links?: { label: string; onPress: () => void }[];
  /** A workout is running: the block says so above the title. */
  live?: string | null;
};

/** How many exercises the block lists before "and N more". */
const ITEMS_SHOWN = 4;

/**
 * Today's training on a card in the page's own colours (it was a black panel in light mode too, until
 * 2026-12-10): the session name large, the
 * first exercises as a short numbered list, the one teal action bar, and the other ways in as text links.
 */
export function TodayPanel({ title, detail, items = [], summary, action, links = [], live }: TodayProps) {
  return (
    <TodayPanelBody title={title} detail={detail} items={items} summary={summary} action={action} links={links} live={live} />
  );
}

function TodayPanelBody({ title, detail, items = [], summary, action, links = [], live }: TodayProps) {
  const t = useTheme();
  const c = t.color;
  const shown = items.slice(0, ITEMS_SHOWN);
  const more = items.length - shown.length;
  const large = useLargeText();
  return (
    <View style={[styles.today, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.todayHead}>
        {live ? (
          <View style={styles.liveRow}>
            <View style={[styles.liveDot, { backgroundColor: c.accentText }]} />
            <T variant="label" style={{ color: c.accentText }}>
              {live}
            </T>
          </View>
        ) : null}
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          numberOfLines={2}
          style={[t.text("title"), styles.todayTitle, t.fontsLoaded && { fontFamily: fontFaces.display["800"] }, { color: c.text }]}
        >
          {title}
        </Text>
        {detail ? (
          <T variant="small" tone="textMuted">
            {detail}
          </T>
        ) : null}
      </View>

      {shown.length > 0 ? (
        <View accessibilityRole="list" style={[styles.items, { borderTopColor: c.border }]}>
          {shown.map((it, i) => (
            <View key={it.key} style={[styles.item, { borderBottomColor: c.border }]}>
              <T variant="label" tone="textMuted" numeric style={[styles.itemNumber, large && styles.itemNumberLarge]}>
                {i + 1}
              </T>
              {large ? (
                // Large text: the name gets the full line, the target goes under it.
                <View style={styles.itemName}>
                  <T variant="body">{it.name}</T>
                  {it.target ? (
                    <T variant="small" tone="textMuted" numeric>
                      {it.target}
                    </T>
                  ) : null}
                </View>
              ) : (
                <>
                  <T variant="body" numberOfLines={1} style={styles.itemName}>
                    {it.name}
                  </T>
                  {it.target ? (
                    <T variant="small" tone="textMuted" numeric>
                      {it.target}
                    </T>
                  ) : null}
                </>
              )}
            </View>
          ))}
          {more > 0 || summary ? (
            <T variant="small" tone="textMuted" style={styles.itemsFoot}>
              {[more > 0 ? `and ${more} more` : null, summary].filter(Boolean).join(" · ")}
            </T>
          ) : null}
        </View>
      ) : null}

      <ActionBar label={action.label} hint={action.hint} onPress={action.onPress} />

      {links.length > 0 ? (
        <View style={[styles.links, large && styles.linksStacked]}>
          {links.map((l) => (
            <Pressable
              key={l.label}
              accessibilityRole="button"
              onPress={l.onPress}
              hitSlop={6}
              style={({ pressed }) => [styles.link, large && styles.linkStacked, pressed && { backgroundColor: c.surfacePressed }]}
            >
              <T variant="label" tone="link" numberOfLines={large ? undefined : 1} align="center">
                {l.label}
              </T>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The teal action bar: the one thing to press on Home. */
function ActionBar({ label, hint, onPress }: { label: string; hint?: string; onPress: () => void }) {
  const t = useTheme();
  const c = t.color;
  const [pressing, setPressing] = useState(false);
  return (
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
      style={[styles.bar, { backgroundColor: pressing ? c.accentPressed : c.accent }]}
    >
      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[t.text("action"), styles.barText, { color: c.onAccent }]}>
        {label}
      </Text>
      <Icon name="arrow.right" size={20} color={c.onAccent} />
    </PressScale>
  );
}

// ---------------------------------------------------------------------------------------------------
// The week and the season: supporting facts, smaller than Today.

/**
 * My week: one segment per day of my goal (seven without one), filled per day trained, and the count.
 * Teal is mine. Without a goal, a link to set one.
 */
export function MyWeek({ days, goal, streak, onSetGoal }: { days: number; goal: number | null; streak: number; onSetGoal: () => void }) {
  const t = useTheme();
  const c = t.color;
  const segments = Math.min(7, goal ?? 7);
  const done = goal !== null && days >= goal;
  const spoken = goal === null ? `${days} ${days === 1 ? "day" : "days"} trained this week, no weekly goal` : `${days} of ${goal} days this week${done ? ", goal reached" : ""}`;
  return (
    <View style={styles.block} accessible accessibilityLabel={spoken}>
      <View style={styles.blockHead}>
        <T variant="heading">This week</T>
        <T variant="label" numeric style={{ color: done ? c.accentText : c.text }}>
          {goal === null ? `${days} ${days === 1 ? "day" : "days"}` : `${days} of ${goal} days`}
        </T>
      </View>
      <View style={styles.segments}>
        {Array.from({ length: segments }, (_, i) => (
          <View key={i} style={[styles.segment, { backgroundColor: i < days ? c.accentText : c.track }]} />
        ))}
      </View>
      {goal === null ? (
        <Pressable accessibilityRole="button" onPress={onSetGoal} hitSlop={8} style={styles.inlineLink}>
          <T variant="small" tone="link">
            Set a weekly goal
          </T>
        </Pressable>
      ) : streak > 1 ? (
        <T variant="small" tone="textMuted">{`${streak} weeks in a row at your goal`}</T>
      ) : null}
    </View>
  );
}

export type Ahead = { name: string; rank: number; points: number };

/**
 * My season points, large and in teal (they are mine), with the one comparison that makes them mean
 * something: how far it is to the next place up in my city. No decorative ring.
 */
export function SeasonPoints({ season, points, ahead, leading, onPress }: { season: number; points: number; ahead: Ahead | null; leading: boolean; onPress: () => void }) {
  const t = useTheme();
  const c = t.color;
  const shown = useCountUp(points.toLocaleString("en-US"));
  const gap = ahead ? ahead.points - points : null;
  // The figure that matters (how many points to the next place) in body colour, the rest quiet.
  const lead = ahead && gap !== null ? (gap <= 0 ? "Level" : gap.toLocaleString("en-US")) : leading ? "First" : null;
  const rest = ahead && gap !== null ? (gap <= 0 ? ` with ${ahead.name}, #${ahead.rank}` : ` points to pass ${ahead.name}, #${ahead.rank}`) : leading ? " in your city" : null;
  const line = lead ? `${lead}${rest}` : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${points.toLocaleString("en-US")} season points${line ? `. ${line}` : ""}`}
      accessibilityHint="Opens your season and workouts"
      onPress={onPress}
      style={({ pressed }) => [styles.block, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.blockHead}>
        <T variant="heading">{`${season} season`}</T>
        <Icon name="chevron.right" size={16} color={c.textMuted} />
      </View>
      <View style={styles.pointsRow}>
        <Text
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[t.text("display"), styles.points, { color: c.accentText }]}
        >
          {shown}
        </Text>
        <T variant="label" tone="textMuted" style={styles.pointsUnit}>
          points
        </T>
      </View>
      {lead ? (
        <T variant="body" tone="textMuted" numberOfLines={2}>
          <T variant="body" numeric style={styles.strong}>
            {lead}
          </T>
          {rest}
        </T>
      ) : null}
    </Pressable>
  );
}

export type Figure = { key: string; label: string; value: string | null; context: string; onPress?: () => void };

/**
 * Three figures in equal columns, each centred: what it is (small caps), the number, where. A figure the
 * app doesn't have yet shows a dash and why, so every column keeps its place.
 */
export function Figures({ items }: { items: Figure[] }) {
  const t = useTheme();
  const c = t.color;
  // Large text: one figure per row (label and place on the left, the number on the right), never cut off.
  if (useLargeText()) {
    return (
      <View style={[styles.figures, styles.figuresStacked, { borderColor: c.border }]}>
        {items.map((f, i) => (
          <Pressable
            key={f.key}
            accessibilityRole={f.onPress ? "button" : undefined}
            accessibilityLabel={`${f.label}: ${f.value ?? "not yet"}, ${f.context}`}
            onPress={f.onPress}
            style={({ pressed }) => [styles.figureRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: c.border }, pressed && f.onPress ? { backgroundColor: c.surfacePressed } : null]}
          >
            <View style={styles.flex}>
              <T variant="label">{f.label}</T>
              <T variant="small" tone="textMuted">
                {f.context}
              </T>
            </View>
            <Text maxFontSizeMultiplier={1.3} style={[t.text("title"), styles.figureValueRow, t.fontsLoaded && { fontFamily: fontFaces.display["800"] }, { color: f.value ? c.text : c.textMuted }]}>
              {f.value ?? "–"}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }
  return (
    <View style={[styles.figures, { borderColor: c.border }]}>
      {items.map((f, i) => (
        <Pressable
          key={f.key}
          accessibilityRole={f.onPress ? "button" : undefined}
          accessibilityLabel={`${f.label}: ${f.value ?? "not yet"}, ${f.context}`}
          onPress={f.onPress}
          style={({ pressed }) => [styles.figure, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth * 2, borderLeftColor: c.border }, pressed && f.onPress ? { backgroundColor: c.surfacePressed } : null]}
        >
          <T variant="caption" tone="textMuted" align="center" numberOfLines={1} maxFontSizeMultiplier={1.35} style={styles.figureLabel}>
            {f.label}
          </T>
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={[t.text("title"), styles.figureValue, t.fontsLoaded && { fontFamily: fontFaces.display["800"] }, { color: f.value ? c.text : c.textMuted }]}
          >
            {f.value ?? "–"}
          </Text>
          <T variant="caption" tone="textMuted" align="center" numberOfLines={1} maxFontSizeMultiplier={1.35}>
            {f.context}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------------
// The squad at a glance: the detail lives on the Squad tab.

export type GlanceMember = { id: string; name: string; path: string | null; trained: boolean; isMe: boolean };

/**
 * The squad in two lines: everyone's face (a teal ring for those who trained this week), how many have,
 * and the latest teammate workout. Tapping opens the Squad tab, where the full week and activity are.
 */
export function SquadGlance({ name, members, latest, request, onOpen, onRequest }: {
  name: string;
  members: GlanceMember[];
  latest: { who: string; what: string; points: string | null } | null;
  /** A join request waiting for me (captain): "Rafa M. wants to join". */
  request: string | null;
  onOpen: () => void;
  onRequest: () => void;
}) {
  const t = useTheme();
  const c = t.color;
  const trained = members.filter((m) => m.trained).length;
  const large = useLargeText();
  return (
    <View style={styles.block}>
      <Pressable accessibilityRole="button" accessibilityHint="Opens your squad" onPress={onOpen} style={({ pressed }) => [styles.glance, pressed && { opacity: 0.7 }]}>
        <View style={styles.blockHead}>
          <T variant="heading" numberOfLines={1} style={styles.flex}>
            {name}
          </T>
          <Icon name="chevron.right" size={16} color={c.textMuted} />
        </View>
        <View style={[styles.faces, large && styles.stacked]}>
          <View style={styles.faceRow}>
            {members.map((m, i) => (
              <View key={m.id} style={[styles.face, i > 0 && (large ? styles.faceOverlapLarge : styles.faceOverlap), { borderColor: m.trained ? c.accentText : c.background }]}>
                <Avatar name={m.name} path={m.path} size={large ? 40 : 30} />
              </View>
            ))}
          </View>
          <T variant="small" tone="textMuted" style={styles.flex} numberOfLines={2}>
            {`${trained} of ${members.length} trained`}
          </T>
        </View>
        {latest ? (
          <View style={styles.latest}>
            <T variant="small" numberOfLines={large ? 3 : 1} style={styles.flex}>
              <T variant="small" style={styles.strong}>
                {latest.who}
              </T>
              <T variant="small" tone="textMuted">{` · ${latest.what}`}</T>
            </T>
            {latest.points ? (
              <T variant="label" numeric>
                {latest.points}
              </T>
            ) : null}
          </View>
        ) : null}
      </Pressable>
      {request ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRequest}
          style={({ pressed }) => [styles.request, { backgroundColor: pressed ? c.accentSoftPressed : c.accentSoft }]}
        >
          {large ? null : <Icon name="person.badge.plus" size={18} color={c.text} />}
          <T variant="small" style={styles.flex}>
            {request}
          </T>
          <T variant="label" tone="link">
            Review
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/** A quiet top line: who and when, with my avatar (opens Me). */
export function HomeTopLine({ children, avatar }: { children: ReactNode; avatar: ReactNode }) {
  return (
    <View style={styles.top}>
      <View style={styles.flex}>{children}</View>
      {avatar}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strong: { fontWeight: "600" },
  top: { flexDirection: "row", alignItems: "center", gap: space.md },

  today: { borderRadius: radius.card, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, padding: space.lg - 4, gap: space.md },
  todayHead: { gap: space.xs },
  todayTitle: { fontSize: 40, lineHeight: 42, textTransform: "uppercase", letterSpacing: -0.2 },
  liveRow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  items: { borderTopWidth: StyleSheet.hairlineWidth },
  item: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: 40, paddingVertical: space.xxs, borderBottomWidth: StyleSheet.hairlineWidth },
  itemNumber: { width: 18 },
  itemNumberLarge: { width: 30, alignSelf: "flex-start", paddingTop: space.xs },
  itemName: { flex: 1 },
  itemsFoot: { paddingTop: space.sm },
  bar: { height: 56, borderRadius: radius.bar, borderCurve: "continuous", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg - 4 },
  barText: { flexShrink: 1 },
  // Each link is as wide as its words (equal thirds cut "Other workout" off on a 375pt iPhone SE).
  links: { flexDirection: "row", justifyContent: "space-between", marginTop: -space.sm, marginBottom: -space.sm, marginHorizontal: -space.sm },
  linksStacked: { flexDirection: "column", marginTop: 0 },
  linkStacked: { flexShrink: 0 },
  link: { flexShrink: 1, minHeight: minTouch, alignItems: "center", justifyContent: "center", paddingHorizontal: space.sm, borderRadius: radius.pill },

  block: { gap: space.sm },
  blockHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  inlineLink: { alignSelf: "flex-start", minHeight: 28, justifyContent: "center" },
  segments: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 10, borderRadius: 3 },

  pointsRow: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  points: { flexShrink: 1, fontSize: 56, lineHeight: 58 },
  pointsUnit: { marginBottom: 2 },

  figures: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth * 2, borderBottomWidth: StyleSheet.hairlineWidth * 2 },
  figure: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: space.md, paddingHorizontal: space.xs, gap: 2, minHeight: minTouch * 2 },
  figureLabel: { textTransform: "uppercase", letterSpacing: 0.6 },
  figureValue: { textAlign: "center", fontSize: 30, lineHeight: 34, fontVariant: ["tabular-nums"], alignSelf: "stretch" },

  glance: { gap: space.sm },
  faces: { flexDirection: "row", alignItems: "center", gap: space.md },
  faceRow: { flexDirection: "row" },
  face: { borderWidth: 2, borderRadius: radius.pill, padding: 1 },
  faceOverlap: { marginLeft: -6 },
  faceOverlapLarge: { marginLeft: -4 },
  latest: { flexDirection: "row", alignItems: "center", gap: space.sm },
  request: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch + 4, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.field, borderCurve: "continuous" },
  stacked: { flexDirection: "column", alignItems: "flex-start", gap: space.sm },
  figuresStacked: { flexDirection: "column" },
  figureRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.sm, minHeight: minTouch + 12 },
  figureValueRow: { fontSize: 30, lineHeight: 34, fontVariant: ["tabular-nums"] },
});
