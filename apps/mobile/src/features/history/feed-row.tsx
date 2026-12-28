import { SEP } from "@squad-six/shared";
import { Avatar } from "@/components/avatar";
import { ListRow } from "@/components/list-row";

/**
 * A workout in the squad's feed as one row: who, what, when and how long, with the outcome on the right
 * (points in the accent when earned). Used by the Squad tab and "Squad lately" on Home.
 */
export function FeedRow(p: {
  name: string;
  nameForInitials: string | null;
  mine: boolean;
  activity: string;
  when: string;
  minutes: number;
  outcome: string;
  earned: boolean;
  avatarPath: string | null;
  inset?: boolean;
  reportable?: boolean;
  divider?: boolean;
  onPress?: () => void;
}) {
  return (
    <ListRow
      inset={p.inset}
      divider={p.divider}
      title={`${p.name}${SEP}${p.activity}`}
      subtitle={`${p.when}${SEP}${p.minutes} min`}
      value={p.outcome}
      figure={p.earned}
      onPress={p.onPress}
      accessibilityLabel={`${p.name}, ${p.activity}, ${p.when}, ${p.minutes} minutes, ${p.outcome}`}
      leading={<Avatar name={p.nameForInitials} path={p.avatarPath} size={36} tone={p.mine ? "accent" : "raised"} reportable={!p.mine && (p.reportable ?? true)} />}
    />
  );
}
