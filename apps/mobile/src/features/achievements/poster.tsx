import { spoken, unbroken, type SocialAchievementCard } from "@squad-six/shared";
import type { RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { Poster, PosterBrand, posterText, px } from "@/components/poster";
import { Bleed } from "@/components/print";
import { T } from "@/components/screen-text";
import type { CardHandle } from "@/lib/share-image";
import { artworkFor, CREAM } from "@/theme/prints";
import { Face } from "./face";
import { lineOf } from "./record";

type Props = {
  card: SocialAchievementCard;
  /** Whose it is, unless it is a squad's. */
  athlete: { id: string; name: string };
  /** How wide it stands on this screen. The picture itself keeps its size. */
  width: number;
  picture: RefObject<CardHandle | null>;
};

// An achievement as the picture that leaves the app: its print out to all four edges, and on its ground what it is called, whose
// it is, and when it was earned. A title stands in the season it was won in.
export function AchievementPoster({ card, athlete, width, picture }: Props) {
  const artwork = artworkFor(card.artwork, card.period_id);
  const line = lineOf(card);
  const name = card.squad?.name ?? athlete.name;
  return (
    <Poster width={width} picture={picture} label={`${card.name}. ${name}. ${spoken(line)}.`}>
      {artwork ? <Bleed artwork={artwork} /> : null}
      <View style={styles.words}>
        <T variant="workoutTitle" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={styles.title}>
          {unbroken(card.name)}
        </T>
        <View style={styles.credit}>
          <Face owner={card.squad ? { kind: "squad", id: card.squad.id } : { kind: "athlete", id: athlete.id }} name={name} size={px(36)} />
          <View style={styles.who}>
            <T variant="label" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.name}>
              {name}
            </T>
            <T variant="caption" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[posterText.small, styles.cream]}>
              {line}
            </T>
          </View>
          <PosterBrand color={CREAM} />
        </View>
      </View>
    </Poster>
  );
}

const styles = StyleSheet.create({
  words: { position: "absolute", left: px(20), right: px(20), bottom: px(14), gap: px(3) },
  title: { fontSize: px(42), lineHeight: px(44), color: CREAM },
  credit: { flexDirection: "row", alignItems: "center", gap: px(10) },
  who: { flex: 1 },
  name: { fontSize: px(14), lineHeight: px(18), color: CREAM },
  cream: { color: CREAM },
});
