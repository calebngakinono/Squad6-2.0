import { joinParts, seasonOf, spoken, type SocialWorkoutCard } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Facts, type Fact } from "@/components/facts";
import { T } from "@/components/screen-text";
import { SeasonScene } from "@/components/season-scene";
import { posterWords } from "@/features/history/share-card";
import { activityLabel, dayLabel } from "@/features/history/view";
import { useUnitSystem } from "@/features/settings/units";
import { allDone } from "@/features/workout/mountains";
import { space } from "@/theme/tokens";
import { Posted } from "./posted";
import { PostedRange } from "./posted-range";

/** As wide as the screen, like a photo, and about as flat as the prints themselves. */
const SHAPE = 0.54;

type Props = {
  card: SocialWorkoutCard;
  /** The day of the post. A workout from another day says which. */
  postedOn: string;
  /** In the feed it opens the post. */
  onPress?: () => void;
};

// A workout in a post, and in front of its picture what the server had counted when it was posted. One in the gym has mountains
// of its own, a mountain for every exercise and as high as it had sets. Any other one stands in its season's place. A workout
// without points says how long it was and claims nothing else.
export function PostedWorkout({ card, postedOn, onPress }: Props) {
  const { width } = useWindowDimensions();
  const miles = useUnitSystem() === "us";
  const { figure, facts } = posterWords(card, miles);
  const name = activityLabel(card.activity, card.name);
  const all: Fact[] = [figure, ...facts]
    // The server keeps whole minutes.
    .filter((f) => card.active_minutes >= 1 || f.label !== "seconds")
    .map((f) => (/^points?$/.test(f.label) ? { ...f, tone: "accent" } : f));
  // The mountains say how many exercises there were.
  const shown = all.filter((f) => !/^exercises?$/.test(f.label));
  const note = joinParts(
    card.active_minutes < 1 && "Under a minute",
    card.outcome === "unverified" && "Timer only, no points",
    card.local_date !== postedOn && dayLabel(card.local_date, new Date()),
  );
  const label = spoken(joinParts(name, ...all.map((f) => f.spoken ?? `${f.value} ${f.label}`), note));
  const words = (
    <>
      <T variant="workoutCompact">{name}</T>
      {shown.length > 0 ? <Facts facts={shown} /> : null}
      {note ? (
        <T variant="small" tone="textSecondary">
          {note}
        </T>
      ) : null}
    </>
  );
  const season = seasonOf(card.local_date);
  return card.sets ? (
    <PostedRange season={season.seasonType!} climbs={allDone(card.sets)} label={label} onPress={onPress}>
      {words}
    </PostedRange>
  ) : (
    <Posted label={label} onPress={onPress}>
      <SeasonScene season={season.id} tall={Math.round(width * SHAPE)}>
        <View style={styles.words}>{words}</View>
      </SeasonScene>
    </Posted>
  );
}

const styles = StyleSheet.create({ words: { gap: space.xxs } });
