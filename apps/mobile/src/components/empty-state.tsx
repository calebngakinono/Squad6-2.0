import { StyleSheet, View, type ImageSourcePropType } from "react-native";
import { Photo } from "@/components/photo";
import { Button } from "@/components/button";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";

type Props = {
  /** What is missing, in plain words ("No workouts yet"). */
  title: string;
  /** Why, and what happens next ("Finished workouts show up here with their points."). */
  message?: string;
  /** The one thing to do about it. */
  action?: { label: string; onPress: () => void };
  /** A photograph above the words, for the empty states that start something (no squad, no posts). */
  image?: ImageSourcePropType;
};

// Shown in place of content that does not exist yet. Says what is missing and how to change that;
// never shows demo or made-up data as filler.
export function EmptyState({ title, message, action, image }: Props) {
  return (
    <View style={[styles.wrap, image ? styles.withImage : null]} accessibilityLiveRegion="polite">
      {image ? <Photo source={image} aspectRatio={3 / 2} /> : null}
      <View style={styles.text}>
        <T variant="headline" align="center">
          {title}
        </T>
        {message ? (
          <T tone="textMuted" align="center">
            {message}
          </T>
        ) : null}
      </View>
      {action ? <Button label={action.label} variant="secondary" onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg, paddingVertical: space.xxl, paddingHorizontal: space.md },
  withImage: { paddingTop: space.sm, paddingHorizontal: 0 },
  text: { gap: space.sm },
});
