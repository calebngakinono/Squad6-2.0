import { joinParts, periodById, type SocialSeasonCard } from "@squad-six/shared";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { PICTURE, SeasonPicture } from "@/features/recaps/picture";
import { spokenOf, whoseOf, wordsOf } from "@/features/recaps/view";
import { Field } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Props = { card: SocialSeasonCard; onPress?: () => void };

// A season in a post: its weeks as mountains from edge to edge, like a photo, with what its athlete chose to show. Very large words
// stand above it.
export function PostedSeason({ card, onPress }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const on = fontScale <= layout.largeText;
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={spokenOf(card)}
      accessibilityHint={onPress && "Opens this post"}
      disabled={!onPress}
      onPress={onPress}
    >
      {on ? null : <Words card={card} />}
      <Field>
        <View style={[styles.picture, { height: Math.round((width * PICTURE.tall) / PICTURE.wide) }]}>
          <SeasonPicture card={card} unit={width / PICTURE.wide} grow={Math.max(1, fontScale)} worded={on} />
        </View>
      </Field>
    </Pressable>
  );
}

function Words({ card }: { card: SocialSeasonCard }) {
  const { title, more, facts, lines } = wordsOf(card);
  const whose = whoseOf(card);
  return (
    <View style={styles.words}>
      <T variant="sign">{periodById(card.season).name}</T>
      {whose ? <T>{whose}</T> : null}
      {title ? <T variant="headline">{joinParts(title, more)}</T> : null}
      {[...facts.map((f) => `${f.value} ${f.label}`), ...lines].map((line) => (
        <T key={line}>{line}</T>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { overflow: "hidden" },
  words: { gap: space.xxs, paddingHorizontal: layout.gutter, paddingBottom: space.inset },
});
