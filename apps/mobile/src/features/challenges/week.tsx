import { seasonTypeOf, type MyChallenge } from "@squad-six/shared";
import { router } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { EmptyState } from "@/components/empty-state";
import { LanternRow } from "@/components/lantern-lake";
import { Medal } from "@/components/medal";
import { Notice } from "@/components/notice";
import { Ruled } from "@/components/ruled";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { TextLink } from "@/components/text-link";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";
import { closingTime, joining, joinLabel, levelsOf, squadWords, tierLabel, unitsSpoken, whyNot, type Level, type SquadChallenge, type TieredChallenge } from "./view";

type Props = {
  challenges: readonly MyChallenge[];
  today: string;
  miles: boolean;
  busy: boolean;
  onJoin: () => void;
  /** To the squad's half of the tab, for somebody who has none yet. */
  onSquad: () => void;
};

// This week's challenges under their picture: what every level takes and pays, how the squad is doing together, and next week.
// Levels, progress and points come from the server (my_challenges). This only shows them.
export function WeekChallenges({ challenges, today, miles, busy, onJoin, onSquad }: Props) {
  const { in: mine, open } = joining(challenges);
  if (challenges.length === 0) {
    return (
      <EmptyState
        title="No challenges right now"
        message="They need your home time zone, because a week begins on Monday where you live. You can check it in Settings."
        action={{ label: "Open Settings", onPress: () => router.push("/settings") }}
      />
    );
  }
  const measured = challenges.some((c) => c.kind === "individual_tiered" && c.config.distance_goals.length > 0);
  return (
    <View style={styles.page}>
      {challenges.some((c) => !c.scoring_on) ? <Notice tone="info" message="Points aren’t switched on yet. Workouts count for challenges once they are." /> : null}
      {challenges.map((c) =>
        c.kind === "individual_tiered" ? (
          <Levels key={c.challenge_id} challenge={c} miles={miles} why={whyNot(c, mine)} />
        ) : (
          <SquadPart key={c.challenge_id} challenge={c} today={today} why={whyNot(c, mine)} onSquad={onSquad} />
        ),
      )}
      {mine && open?.week !== "current" ? (
        // Quiet, so that it doesn't outshout the week that is under way.
        <Ruled gap={0}>
          <SectionHeader title="Next week" />
          <T tone="textSecondary">{open ? "The same challenges start again on Monday." : "You’re in. It starts on Monday."}</T>
          {open ? <TextLink label={busy ? "Joining…" : joinLabel(open.challenges.map((c) => c.title), open.week)} disabled={busy} onPress={onJoin} /> : null}
        </Ruled>
      ) : null}
      <T variant="small" tone="textMuted">
        {[
          `Weeks run from Monday to Sunday. Joining closes on ${closingTime(challenges[0].join_closes_at)}, and only workouts you start after joining count.`,
          measured ? "Distance counts when it was measured, not typed in." : "",
        ].join(" ")}
      </T>
    </View>
  );
}

function Levels({ challenge: c, miles, why }: { challenge: TieredChallenge; miles: boolean; why: string | null }) {
  const levels = levelsOf(c, miles);
  return (
    <View>
      <SectionHeader title={c.title} />
      {levels.map((level) => (
        <LevelRow key={level.tier} level={level} joined={c.joined} paid={c.points} />
      ))}
      {why ? <T style={styles.after}>{why}</T> : null}
      <T variant="small" tone="textMuted" style={styles.after}>
        {c.description}
      </T>
    </View>
  );
}

function LevelRow({ level, joined, paid }: { level: Level; joined: boolean; paid: number }) {
  const { color } = useTheme();
  const name = tierLabel(level.tier);
  const ways = joined ? level.progress : level.goal;
  const earned = level.best && paid > 0;
  return (
    <View
      accessible
      accessibilityLabel={`${name}${level.reached ? ", reached" : ""}. ${unitsSpoken(ways.join(", "))}. ${earned ? `${paid} points earned` : `${level.points} points`}`}
      style={[styles.level, { borderBottomColor: color.border }]}
    >
      <Medal level={level.tier} reached={level.reached} size={48} />
      <View style={styles.what}>
        <T variant="headline">{name}</T>
        {ways.map((way) => (
          <T key={way} variant="small" tone="textMuted" numeric>
            {/* The unit stays on the line of its number. */}
            {way.replace(/ (?=(mi|km)$)/, "\u00A0")}
          </T>
        ))}
      </View>
      <Worth points={earned ? paid : level.points} word={earned ? "earned" : "points"} earned={earned} />
    </View>
  );
}

/** What something pays, at the end of its row. */
function Worth({ points, word, earned }: { points: number; word: string; earned: boolean }) {
  const large = useWindowDimensions().fontScale > layout.largeText;
  return (
    <View style={[styles.worth, large && styles.narrow]}>
      <T variant="metric" tone={earned ? "accent" : "text"} numeric>
        {points}
      </T>
      <T variant="caption" tone="textMuted" align="right">
        {word}
      </T>
    </View>
  );
}

/** What the squad does together: a lantern for everybody who was in it when the week began, lit once they have done their part. */
function SquadPart({ challenge: c, today, why, onSquad }: { challenge: SquadChallenge; today: string; why: string | null; onSquad: () => void }) {
  const { color } = useTheme();
  const { squad, mine } = squadWords(c);
  const earned = c.tier !== null && c.points > 0;
  return (
    <View style={[styles.squad, { borderTopColor: color.borderStrong }]}>
      {c.squad_roster ? <LanternRow season={seasonTypeOf(today)} count={c.squad_roster} lit={c.squad_qualified ?? 0} /> : null}
      <View style={styles.level}>
        <View style={styles.what}>
          <T variant="heading" accessibilityRole="header">
            {c.title}
          </T>
          {squad ? <T variant="headline" lineBreakStrategyIOS="push-out">{squad}</T> : null}
          {mine ? <T numeric>{mine}</T> : null}
          {why ? <T>{why}</T> : null}
        </View>
        <Worth points={earned ? c.points : c.config.points} word={earned ? "earned" : "points each"} earned={earned} />
      </View>
      {c.join_blocked === "not_in_squad" && !c.joined ? <TextLink label="Join or start a squad" onPress={onSquad} /> : null}
      <T variant="small" tone="textMuted">
        {c.description}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  level: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.inset, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "transparent" },
  what: { flex: 1, gap: space.xxs },
  worth: { alignItems: "flex-end" },
  // Very large words need the room more.
  narrow: { maxWidth: "24%" },
  after: { paddingTop: space.inset },
  squad: { borderTopWidth: 1 },
});
