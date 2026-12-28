import { periodById, unbroken, type SocialSeasonCard } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { PosterFact } from "@/components/poster";
import { T } from "@/components/screen-text";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { metals, seasons } from "@/theme/print-files";
import { CREAM, cupOf } from "@/theme/prints";
import { Months, SeasonRange } from "./season-range";
import { calendarOf, whoseOf, wordsOf } from "./view";

/** It is laid out on so many units, like every picture that leaves the app. */
export const PICTURE = { wide: 360, tall: 450 };

type Props = {
  card: SocialSeasonCard;
  /** Whose it is, where nothing beside it says so. A squad's own is always on it. */
  name?: string | null;
  /** One of its units in points. */
  unit: number;
  /** How much larger its words are for somebody who reads with larger ones. */
  grow?: number;
  /** Without them it is only the place. */
  worded?: boolean;
  /** Where it comes from, at its foot. */
  brand?: ReactNode;
};

/** What each part of it takes: from the top the season and whose it is, from the foot up the lines, the numbers and the titles. */
const TOP = 17;
const SEASON = 56;
const WHOSE = 20;
const EDGE = 15;
const LINE = 17;
const BRAND = 24;
const GAP = 11;
const NUMBERS = 60;
const TITLE = 30;
const MORE = 23;
/** From the feet of the mountains to the months, and from the end of those to the words. */
const MONTHS = 57;
const UNDER = 9;

/** What stands below decides how high the land can stand. */
function planOf({ title, more, facts, lines }: ReturnType<typeof wordsOf>, { grow, brand, whose }: { grow: number; brand: boolean; whose: boolean }) {
  const foot = Math.max(brand ? BRAND : 0, LINE * grow * lines.length);
  const words = PICTURE.tall - EDGE - (foot > 0 ? foot + GAP : 0) - ((facts.length > 0 ? NUMBERS : 0) + (title ? TITLE : 0) + (more ? MORE : 0)) * grow;
  const months = words - UNDER - LINE * grow;
  const feet = months - MONTHS;
  return { words, months, feet, room: feet - TOP - SEASON - (whose ? WHOSE * grow : 0) - 3 };
}

const NOTHING = { title: null, more: null, facts: [], lines: [] };

// A season as others see it: its weeks as mountains, and of its numbers, titles and places only what somebody chose. A champion's
// cup stands in front of it. The picture that leaves the app (poster.tsx) and a post (features/social/posted-season.tsx) are the same.
export function SeasonPicture({ card, name, unit, grow = 1, worded = true, brand }: Props) {
  const up = useSharedValue(1);
  const season = periodById(card.season);
  const type = season.seasonType!;
  const calendar = calendarOf(season);
  const { title, more, facts, lines } = worded ? wordsOf(card) : NOTHING;
  const whose = worded ? whoseOf(card, name) : "";
  const at = planOf({ title, more, facts, lines }, { grow, brand: !!brand, whose: whose !== "" });
  const cup = (card.titles ?? []).map(({ artwork }) => cupOf(artwork)).find(Boolean);
  const of = (n: number) => n * unit;
  /** The size of its words, and the height of their lines. */
  const type_ = (size: number, line: number) => ({ fontSize: size * unit * grow, lineHeight: line * unit * grow, color: CREAM });
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: seasons[type].ground }]}>
      <SeasonRange
        season={type}
        heights={card.heights}
        all={calendar.weeks}
        width={of(PICTURE.wide)}
        feet={of(at.feet)}
        room={of(at.room)}
        cup={cup ? { name: cup.name, ink: metals[cup.metal] } : null}
        up={up}
      />
      <Months of={calendar.months} width={of(PICTURE.wide)} top={of(at.months)} color={CREAM} style={type_(13, LINE)} />
      {worded ? (
        <View style={[styles.part, { top: of(TOP), left: of(20), right: of(20) }]}>
          <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontSize: of(SEASON), lineHeight: of(SEASON), color: CREAM }}>
            {season.name}
          </T>
          {whose ? (
            <View style={[styles.row, { gap: of(7), marginTop: of(-3) }]}>
              {card.squad ? <SquadAvatar squadId={card.squad.id} size={of(22 * grow)} /> : null}
              <T variant="label" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.shrink, type_(15, 22)]}>
                {whose}
              </T>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.part, { top: of(at.words), left: of(20), right: of(20) }]}>
        {title ? (
          <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={[type_(26, 28), { marginBottom: of(2 * grow) }]}>
            {unbroken(title)}
          </T>
        ) : null}
        {more ? (
          <T variant="caption" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[type_(13, LINE), { marginBottom: of(6 * grow) }]}>
            {unbroken(more)}
          </T>
        ) : null}
        <View style={[styles.row, { gap: of(8) }]}>
          {facts.map((f) => (
            <PosterFact key={f.label} value={f.value} label={f.label} size={40} unit={unit * grow} color={CREAM} />
          ))}
        </View>
      </View>
      <View style={[styles.part, styles.row, { bottom: of(EDGE), left: of(20), right: of(20), gap: of(16) }]}>
        {brand}
        <View style={styles.lines}>
          {lines.map((line) => (
            <T key={line} variant="caption" align={brand ? "right" : undefined} maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={type_(13, LINE)}>
              {line}
            </T>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  part: { position: "absolute" },
  row: { flexDirection: "row", alignItems: "center" },
  shrink: { flexShrink: 1 },
  lines: { flex: 1 },
});
