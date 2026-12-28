import { seasonTypeOf, spoken, type SocialLevelCard } from "@squad-six/shared";
import { Facts, type Fact } from "@/components/facts";
import { T } from "@/components/screen-text";
import { struckIn } from "@/features/challenges/metal";
import { tierLabel } from "@/features/challenges/view";
import { PostedRange } from "./posted-range";

/** How high its mountain is, in sets of a workout's: a higher level stands higher. */
const HIGH: Record<string, number> = { bronze: 2, silver: 3, gold: 4 };

// A challenge level in a post: its mountain, in its metal, in the same night as on the challenges' own page.
export function PostedLevel({ card, onPress }: { card: SocialLevelCard; onPress?: () => void }) {
  const high = HIGH[card.tier] ?? 4;
  const points: Fact = { value: card.points.toLocaleString("en-US"), label: card.points === 1 ? "point" : "points", tone: "accent" };
  const title = `${tierLabel(card.tier)} reached`;
  return (
    <PostedRange season={seasonTypeOf(card.week_start)} climbs={[{ sets: high, done: high }]} metal={struckIn(card.tier)} onPress={onPress} label={spoken(`${title}, ${card.challenge}, ${points.value} ${points.label}`)}>
      <T variant="workoutCompact">{title}</T>
      <Facts facts={[points]} />
      <T variant="small" tone="textSecondary">
        {card.challenge}
      </T>
    </PostedRange>
  );
}
