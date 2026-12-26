import { joinParts, seasonOf, spoken, type SocialWorkoutCard } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Facts, type Fact } from "@/components/facts";
import { T } from "@/components/screen-text";
import { SeasonScene } from "@/components/season-scene";
import { posterWords } from "@/features/history/share-card";
import { activityLabel, dayLabel } from "@/features/history/view";
import { useUnitSystem } from "@/features/settings/units";
import { space } from "@/theme/tokens";

/** As wide as the screen, like a photo, and about as flat as the prints themselves. */
const SHAPE = 0.54;

// A workout in a post: its season's place from edge to edge, and in front of it what the server had counted when it was
// posted. A workout without points says how long it was and claims nothing else.
export function PostedWorkout({ card, postedOn }: { card: SocialWorkoutCard; /** The day of the post. A workout from another day says which. */ postedOn: string }) {
  const { width } = useWindowDimensions();
  const miles = useUnitSystem() === "us";
  const { figure, facts } = posterWords(card, {}, miles);
  const name = activityLabel(card.activity, card.name);
  const all: Fact[] = [figure, ...facts]
    // The server keeps whole minutes.
    .filter((f) => card.active_minutes >= 1 || f.label !== "seconds")
    .map((f) => (/^points?$/.test(f.label) ? { ...f, tone: "accent" } : f));
  const note = joinParts(
    card.active_minutes < 1 && "Under a minute",
    card.outcome === "unverified" && "Timer only, no points",
    card.local_date !== postedOn && dayLabel(card.local_date, new Date()),
  );
  return (
    <SeasonScene season={seasonOf(card.local_date).id} tall={Math.round(width * SHAPE)}>
      <View style={styles.words} accessible accessibilityLabel={spoken(joinParts(name, ...all.map((f) => f.spoken ?? `${f.value} ${f.label}`), note))}>
        <T variant="workoutCompact">{name}</T>
        {all.length > 0 ? <Facts facts={all} /> : null}
        {note ? (
          <T variant="small" tone="textSecondary">
            {note}
          </T>
        ) : null}
      </View>
    </SeasonScene>
  );
}

const styles = StyleSheet.create({ words: { gap: space.xxs } });
