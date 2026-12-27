import { joinParts, periodById, spoken, unbroken } from "@squad-six/shared";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Poster, PosterFact, PosterFoot, posterText, px } from "@/components/poster";
import { T } from "@/components/screen-text";
import { SquadAvatar } from "@/features/squads/squad-photo";
import type { CardHandle } from "@/lib/share-image";
import { metals, seasons } from "@/theme/print-files";
import { CREAM } from "@/theme/prints";
import { Months, SeasonRange } from "./season-range";
import type { SharedRecap } from "./share";
import { calendarOf, pictured, type Choice } from "./view";

type Props = SharedRecap & {
  /** What somebody put on it. */
  chosen: readonly Choice[];
  /** How wide it stands on this screen. The picture itself keeps its size. */
  width: number;
  picture: RefObject<CardHandle | null>;
};

/** Down to the end of the words in its sky. */
const NAME = 96;
/** From the feet of the mountains to the months, and from there to the words. */
const MONTHS = 57;
const WORDS = 26;
/** How tall each part of the words is, and what stands at the foot: the brand, or up to three lines beside it. */
const TITLE = 30;
const MORE = 23;
const NUMBERS = 60;
const EDGE = 15;
const BRAND = 24;
const LINE = 17;
const GAP = 11;

/** What stands below decides how high the land can stand. */
function planOf({ title, more, facts, lines }: ReturnType<typeof pictured>) {
  const foot = EDGE + Math.max(BRAND, LINE * lines.length) + GAP;
  const words = 450 - foot - (facts.length > 0 ? NUMBERS : 0) - (title ? TITLE : 0) - (more ? MORE : 0);
  return { words, months: words - WORDS, feet: words - WORDS - MONTHS };
}

// A season as the picture that leaves the app: its weeks as mountains, whose it is, and of its numbers and places only what
// somebody chose. A champion's cup stands in front of it.
export function RecapPoster({ recap, titles, ranked, name, cup, chosen, width, picture }: Props) {
  const up = useSharedValue(1);
  const season = periodById(recap.period_id);
  const type = season.seasonType!;
  const calendar = calendarOf(season);
  const said = pictured({ recap, titles, ranked }, chosen);
  const { title, more } = said;
  const at = planOf(said);
  const whose = joinParts(name, recap.status === "running" && "so far");
  const label = [season.name, spoken(whose), title, more && spoken(more), ...said.facts.map((f) => `${f.value} ${f.label}`), ...said.lines].filter(Boolean).join(". ");
  return (
    <Poster width={width} picture={picture} label={`${label}.`}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: seasons[type].ground }]}>
        <SeasonRange
          season={type}
          weeks={recap.by_week}
          all={calendar.weeks}
          width={px(360)}
          feet={px(at.feet)}
          room={px(at.feet - NAME)}
          cup={cup && title ? { name: cup.name, ink: metals[cup.metal] } : null}
          up={up}
        />
        <Months of={calendar.months} width={px(360)} top={px(at.months)} color={CREAM} style={posterText.small} />
      </View>
      <View style={styles.sky}>
        <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={1} style={styles.season}>
          {season.name}
        </T>
        <View style={styles.whose}>
          {recap.kind === "squad" ? <SquadAvatar squadId={recap.squad_id} size={px(22)} /> : null}
          <T variant="label" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
            {whose}
          </T>
        </View>
      </View>
      <View style={[styles.words, { top: px(at.words) }]}>
        {title ? (
          <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.title}>
            {unbroken(title)}
          </T>
        ) : null}
        {more ? (
          <T variant="caption" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[posterText.small, styles.more]}>
            {unbroken(more)}
          </T>
        ) : null}
        <View style={styles.facts}>
          {said.facts.map((f) => (
            <PosterFact key={f.label} value={f.value} label={f.label} size={40} color={CREAM} />
          ))}
        </View>
      </View>
      <PosterFoot color={CREAM}>
        <View style={styles.lines}>
          {said.lines.map((line) => (
            <T key={line} variant="caption" align="right" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[posterText.small, styles.cream]}>
              {line}
            </T>
          ))}
        </View>
      </PosterFoot>
    </Poster>
  );
}

const styles = StyleSheet.create({
  sky: { position: "absolute", top: px(17), left: px(20), right: px(20) },
  season: { fontSize: px(56), lineHeight: px(56), color: CREAM },
  whose: { flexDirection: "row", alignItems: "center", gap: px(7), marginTop: px(-3) },
  name: { flexShrink: 1, fontSize: px(15), lineHeight: px(22), color: CREAM },
  words: { position: "absolute", left: px(20), right: px(20) },
  title: { fontSize: px(26), lineHeight: px(28), marginBottom: px(2), color: CREAM },
  more: { marginBottom: px(6), color: CREAM },
  facts: { flexDirection: "row", gap: px(8) },
  lines: { flex: 1 },
  cream: { color: CREAM },
});
