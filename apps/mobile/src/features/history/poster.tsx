import { andList, seasonOf, type SocialWorkoutCard } from "@squad-six/shared";
import type { RefObject } from "react";
import { Image, PixelRatio, StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { SeasonArt } from "@/components/season-art";
import { useUnitSystem } from "@/features/settings/units";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { Sunrise } from "@/features/workout/sunrise";
import type { CardHandle } from "@/lib/share-image";
import { seasonPrint } from "@/theme/seasons";
import { Field, useTheme } from "@/theme/theme";
import { palette } from "@/theme/tokens";
import { posterWords, type Done } from "./share-card";

/** The picture is 1,080 × 1,350 pixels on every phone. It is laid out on 360 × 450 units, and `unit` is one of them in points. */
const WIDE = 360;
const TALL = 450;
const unit = 1080 / WIDE / PixelRatio.get();
const px = (n: number) => n * unit;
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
// never where they were, their route or their heart rate. An image for other people: its words don't follow this phone's text size.
export function WorkoutPoster({ card, done, name, squad, width, picture }: Props) {
  const { color } = useTheme();
  const miles = useUnitSystem() === "us";
  const up = useSharedValue(1);
  const { figure, facts } = posterWords(card, done, miles);
  const season = seasonOf(card.local_date);
  const range = (done.sets ?? []).map((sets) => ({ sets, done: sets }));
  const day = shortDay(card.local_date);
  const said = [figure, ...facts].map((f) => f.spoken ?? `${f.value} ${f.label}`);
  return (
    <View
      style={{ width, height: (width * TALL) / WIDE, overflow: "hidden" }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${name}, ${day}. ${andList(said)}.${squad ? ` ${squad.name}.` : ""}`}
    >
      <Field>
        <View ref={picture} collapsable={false} style={[styles.sheet, { transform: [{ scale: width / px(WIDE) }] }]}>
          {range.length > 0 ? (
            <View style={styles.art}>
              <Sunrise width={px(WIDE)} height={px(GROUND + CUT)} top={px(13)} figure={px(135)} climbs={range} season={season.seasonType!} up={up} />
            </View>
          ) : (
            <View style={styles.art}>
              <SeasonArt print={seasonPrint(season.id)} words="corner" />
            </View>
          )}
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
              <T variant="caption" tone="textSecondary" maxFontSizeMultiplier={1} style={styles.small}>
                {day}
              </T>
            </View>
            <View style={styles.facts}>
              {facts.map((f) => (
                <View key={f.label} style={styles.fact}>
                  <T variant="metric" tone={f.tone ?? "text"} numeric maxFontSizeMultiplier={1} style={styles.value}>
                    {f.value}
                  </T>
                  <T variant="small" tone="textSecondary" maxFontSizeMultiplier={1} style={styles.small}>
                    {f.label}
                  </T>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.foot}>
            <View style={styles.from}>
              <Image source={require("@/assets/images/icon.png")} style={styles.mark} accessible={false} accessibilityIgnoresInvertColors />
              <T variant="brand" maxFontSizeMultiplier={1} style={styles.brand}>
                Squad Six
              </T>
            </View>
            {squad ? (
              <View style={[styles.from, styles.squad]}>
                <SquadAvatar squadId={squad.id} name={squad.name} size={px(24)} />
                <T variant="caption" tone="textSecondary" maxFontSizeMultiplier={1} numberOfLines={1} style={[styles.small, styles.squadName]}>
                  {squad.name}
                </T>
              </View>
            ) : null}
          </View>
        </View>
      </Field>
      {/* Only here: on a dark page its lower half would have no edge. The picture that goes out is drawn without it. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.edge, { borderColor: color.border }]} />
    </View>
  );
}

/** "Dec 25": the picture may leave the phone long after the workout. */
export function shortDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const styles = StyleSheet.create({
  sheet: { width: px(WIDE), height: px(TALL), transformOrigin: "top left", backgroundColor: palette.field.background, overflow: "hidden" },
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
  small: { fontSize: px(13), lineHeight: px(17) },
  facts: { flexDirection: "row", gap: px(8) },
  fact: { flex: 1 },
  value: { fontSize: px(26), lineHeight: px(29) },
  foot: { position: "absolute", left: px(20), right: px(20), bottom: px(15), flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: px(16) },
  from: { flexDirection: "row", alignItems: "center", gap: px(7) },
  mark: { width: px(24), height: px(24), borderRadius: px(12) },
  brand: { fontSize: px(18), lineHeight: px(22) },
  squad: { flexShrink: 1 },
  squadName: { flexShrink: 1 },
  edge: { borderWidth: 1 },
});
