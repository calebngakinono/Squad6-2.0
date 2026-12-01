import { Icon } from "@/components/icon";
import { ListRow } from "@/components/list-row";
import { useTheme } from "@/theme/theme";

type Props = {
  expanded: boolean;
  /** How many rows there are in all ("Show all 23 workouts"). */
  total: number;
  /** What the rows are, plural ("workouts", "squads", "people"). */
  noun: string;
  onToggle: () => void;
  /** Set by ListGroup. */
  inset?: boolean;
  divider?: boolean;
};

// The last row of a long list that is shown collapsed: "Show all 23 workouts" ⌄, or "Show fewer" ⌃.
// Goes inside the list's ListGroup, so it reads as part of the list.
export function ShowMoreRow({ expanded, total, noun, onToggle, inset, divider }: Props) {
  const t = useTheme();
  return (
    <ListRow
      inset={inset}
      divider={divider}
      title={expanded ? "Show fewer" : `Show all ${total} ${noun}`}
      chevron={false}
      trailing={<Icon name={expanded ? "chevron.up" : "chevron.down"} size={14} color={t.color.accentText} />}
      accessibilityLabel={expanded ? `Show fewer ${noun}` : `Show all ${total} ${noun}`}
      onPress={onToggle}
    />
  );
}
