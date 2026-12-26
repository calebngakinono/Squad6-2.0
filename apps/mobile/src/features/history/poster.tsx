import { andList, seasonOf, type SocialWorkoutCard } from "@squad-six/shared";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Poster, PosterFact, PosterFoot, posterText, px } from "@/components/poster";
import { T } from "@/components/screen-text";
import { SeasonArt } from "@/components/season-art";
import { useUnitSystem } from "@/features/settings/units";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { Sunrise } from "@/features/workout/sunrise";
import type { CardHandle } from "@/lib/share-image";
import { seasonPrint } from "@/theme/seasons";
import { posterWords, type Done } from "./share-card";

/** Down to the ground, where the words begin. */
const GROUND = 292;
/** Of the drawing's ground this much is left out: the words stand on the rest. */
const CUT = 14;

type Props = {
  card: SocialWorkoutCard;
  /** What was done in it. With its sets known, the picture is the workout's own range, and the season's place without. */
  done: Done;
  name: string;
  squad: { id: string; name: string } | null;
  /** How wide it stands on this screen. The picture itself keeps its size. */
  width: number;
  picture: RefObject<CardHandle | null>;
};

// A finished workout as the picture that leaves the app. It says what the server counted and what the person logged, and
// never where they were, their route or their heart rate.
export function WorkoutPoster({ card, done, name, squad, width, picture }: Props) {
  const miles = useUnitSystem() === "us";
  const up = useSharedValue(1);
  const { figure, facts } = posterWords(card, done, miles);
  const season = seasonOf(card.local_date);
  const range = (done.sets ?? []).map((sets) => ({ sets, done: sets }));
  const day = shortDay(card.local_date);
  const said = [figure, ...facts].map((f) => f.spoken ?? `${f.value} ${f.label}`);
  return (
    <Poster width={width} picture={picture} label={`${name}, ${day}. ${andList(said)}.${squad ? ` ${squad.name}.` : ""}`}>
      <View style={styles.art}>
        {range.length > 0 ? (
          <Sunrise width={px(360)} height={px(GROUND + CUT)} top={px(13)} figure={px(135)} climbs={range} season={season.seasonType!} up={up} />
        ) : (
          <SeasonArt print={seasonPrint(season.id)} words="corner" />
        )}
      </View>
      <View style={[styles.sky, range.length > 0 && styles.beside]}>
        <T variant="timer" numeric maxFontSizeMultiplier={1} style={figure.value.length > 4 ? styles.long : styles.figure}>
          {figure.value}
        </T>
        <T variant="sign" maxFontSizeMultiplier={1} style={styles.counts}>
          {figure.label}
        </T>
      </View>
      <View style={styles.words}>
        <View style={styles.title}>
          <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.name}>
            {name}
          </T>
          <T variant="caption" tone="textSecondary" maxFontSizeMultiplier={1} style={posterText.small}>
            {day}
          </T>
        </View>
        <View style={styles.facts}>
          {facts.map((f) => (
            <PosterFact key={f.label} value={f.value} label={f.label} tone={f.tone} />
          ))}
        </View>
      </View>
      <PosterFoot>
        {squad ? (
          <View style={styles.squad}>
            <SquadAvatar squadId={squad.id} name={squad.name} size={px(24)} />
            <T variant="caption" tone="textSecondary" maxFontSizeMultiplier={1} numberOfLines={1} style={[posterText.small, styles.squadName]}>
              {squad.name}
            </T>
          </View>
        ) : null}
      </PosterFoot>
    </Poster>
  );
}

/** "Dec 25": the picture may leave the phone long after the workout. */
export function shortDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const styles = StyleSheet.create({
  art: { position: "absolute", top: 0, left: 0, right: 0, height: px(GROUND + CUT) },
  sky: { position: "absolute", top: px(20), left: px(19) },
  beside: { flexDirection: "row", alignItems: "baseline", gap: px(9) },
  figure: { fontSize: px(116), lineHeight: px(116) },
  // "26.22" and "1,024" stay clear of the sun.
  long: { fontSize: px(88), lineHeight: px(116) },
  counts: { fontSize: px(31), lineHeight: px(33) },
  words: { position: "absolute", top: px(GROUND + 3), left: px(20), right: px(20), gap: px(6) },
  title: { flexDirection: "row", alignItems: "baseline", gap: px(12) },
  name: { flex: 1, fontSize: px(44), lineHeight: px(50) },
  facts: { flexDirection: "row", gap: px(8) },
  squad: { flexDirection: "row", alignItems: "center", gap: px(7), flexShrink: 1 },
  squadName: { flexShrink: 1 },
});
