import { spoken, unbroken, type SocialAchievementCard } from "@squad-six/shared";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bleed } from "@/components/print";
import { T } from "@/components/screen-text";
import { lineOf } from "@/features/achievements/record";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { artworkFor, CREAM } from "@/theme/prints";
import { Field } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";

type Props = { card: SocialAchievementCard; onPress?: () => void };

// An achievement in a post: its print from edge to edge like a photo, and on its ground what it is called and when it was earned.
// Very large words stand above it. An artwork that this version of the app doesn't have yet is left to the words.
export function PostedAchievement({ card, onPress }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const artwork = artworkFor(card.artwork, card.period_id);
  const on = artwork !== null && fontScale <= layout.largeText;
  const line = lineOf(card);
  const ink = on ? styles.cream : null;
  const words = (
    <View style={on ? styles.on : styles.above}>
      <T variant="workoutTitle" numberOfLines={on ? 1 : undefined} adjustsFontSizeToFit={on} minimumFontScale={0.6} style={ink}>
        {unbroken(card.name)}
      </T>
      {card.squad ? (
        <View style={styles.squad}>
          <SquadAvatar squadId={card.squad.id} size={size.avatar.small} />
          <View style={styles.shrink}>
            <T variant="label" style={ink}>
              {card.squad.name}
            </T>
            <T variant="small" style={ink}>
              {line}
            </T>
          </View>
        </View>
      ) : (
        <T variant="label" style={ink}>
          {line}
        </T>
      )}
    </View>
  );
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={[card.name, card.squad?.name, spoken(line)].filter(Boolean).join(", ")}
      accessibilityHint={onPress && "Opens this achievement"}
      disabled={!onPress}
      onPress={onPress}
    >
      {on ? null : words}
      {artwork ? (
        <Field>
          <View style={{ height: Math.round(width * 1.25) }}>
            <Bleed artwork={artwork} />
            {on ? words : null}
          </View>
        </Field>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  on: { position: "absolute", left: layout.gutter, right: layout.gutter, bottom: space.md },
  above: { paddingHorizontal: layout.gutter, paddingBottom: space.inset },
  squad: { flexDirection: "row", alignItems: "center", gap: space.sm },
  shrink: { flexShrink: 1 },
  cream: { color: CREAM },
});
