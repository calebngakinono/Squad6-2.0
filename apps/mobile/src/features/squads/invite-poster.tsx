import type { SeasonType } from "@squad-six/shared";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { LanternLake } from "@/components/lantern-lake";
import { Poster, PosterFact, PosterFoot, posterText, px } from "@/components/poster";
import { T } from "@/components/screen-text";
import type { CardHandle } from "@/lib/share-image";
import { inTwo, lampsOutside, placesOpen, spelledOut } from "./invite";
import { SquadAvatar } from "./squad-photo";

type Props = {
  squad: { id: string; name: string; city: string };
  code: string;
  members: number;
  /** How often they agreed to train, if they did. */
  weekly: number | null;
  season: SeasonType;
  /** How wide it stands on this screen. The picture itself keeps its size. */
  width: number;
  picture: RefObject<CardHandle | null>;
};

/** From the top of the picture to the cord. */
const SKY = 94;
const SHORE = 256;
/** A name this long reads better on two lines than shrunk to one. */
const LONG = 23;

// The picture that invites somebody: the squad's lanterns, and a sign on the first empty hook. It says how many are in it, never
// who, because it can end up anywhere.
export function InvitePoster({ squad, code, members, weekly, season, width, picture }: Props) {
  const facts = [placesOpen(members), weekly ? `${weekly} ${weekly === 1 ? "workout" : "workouts"} a week` : null].filter((fact) => fact !== null);
  const long = squad.name.length > LONG;
  return (
    <Poster width={width} picture={picture} label={`An invitation to ${squad.name}, ${squad.city}. ${facts.join(". ")}. Invite code ${spelledOut(code)}.`}>
      <LanternLake season={season} lamps={lampsOutside(members, "you")} width={px(360)} header={px(SKY)} sign={{ width: px(152), height: px(SKY + 4) }} still>
        <View style={{ height: px(450 - SHORE) }} />
      </LanternLake>
      <T variant="sign" maxFontSizeMultiplier={1} style={styles.call}>
        {"Six people.\nOne mission.\nShow up."}
      </T>
      <View style={styles.words}>
        <View style={styles.title}>
          <View style={styles.name}>
            <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={long ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.5} style={long ? styles.long : styles.large}>
              {squad.name}
            </T>
            <T variant="caption" tone="textSecondary" maxFontSizeMultiplier={1} style={posterText.small}>
              {squad.city}
            </T>
          </View>
          <SquadAvatar squadId={squad.id} name={squad.name} size={px(56)} />
        </View>
        <View style={styles.row}>
          <PosterFact value={inTwo(code)} label="Invite code" size={42} />
          <View style={styles.facts}>
            {facts.map((fact) => (
              <T key={fact} variant="label" maxFontSizeMultiplier={1} style={styles.fact}>
                {fact}
              </T>
            ))}
          </View>
        </View>
      </View>
      <PosterFoot>
        <T variant="caption" tone="textSecondary" maxFontSizeMultiplier={1} style={posterText.small}>
          Get the app and enter the code
        </T>
      </PosterFoot>
    </Poster>
  );
}

const styles = StyleSheet.create({
  call: { position: "absolute", top: px(17), left: px(20), fontSize: px(25), lineHeight: px(26) },
  words: { position: "absolute", top: px(SHORE), left: px(20), right: px(20), gap: px(10) },
  title: { flexDirection: "row", alignItems: "center", gap: px(12) },
  name: { flex: 1 },
  large: { fontSize: px(44), lineHeight: px(50) },
  long: { fontSize: px(27), lineHeight: px(28) },
  row: { flexDirection: "row", alignItems: "center", gap: px(12) },
  facts: { alignItems: "flex-end" },
  fact: { fontSize: px(14), lineHeight: px(20) },
});
