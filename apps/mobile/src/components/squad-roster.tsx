import { SEP, spoken } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Land } from "@/components/enter";
import { Icon } from "@/components/icon";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { firstName, SQUAD_SIZE } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { borderWidth, layout, minTouch, radius, size, space } from "@/theme/tokens";

const descriptions = {
  done: "Workout completed", training: "Training now", rest: "Scheduled rest day",
  quiet: "No workout recorded today", unknown: "Activity unavailable",
};
export type MemberStatus = keyof typeof descriptions;
export type Portrait = {
  id: string;
  name: string | null;
  mine: boolean;
  captain?: boolean;
  path?: string | null;
  status: MemberStatus;
  /** What there is to say about their day: "Gym ∙ 47 min". Only the large portraits show it. */
  detail?: string;
  /** They finished a workout just now: the mark lands. */
  landed?: boolean;
};

type Props = {
  members: readonly Portrait[];
  onMember: (member: Portrait) => void;
  onOpenSeat: () => void;
};

const nameOf = (member: Portrait) => (member.mine ? "You" : member.name?.trim() || "Athlete");

function PortraitMark({ status, landed = false }: Pick<Portrait, "status" | "landed">) {
  const { color } = useTheme();
  if (status === "quiet" || status === "unknown") return null;
  const fill = status === "training" ? color.warning : status === "rest" ? color.info : color.accent;
  const ink = status === "done" ? color.onAccent : color.background;
  return (
    <Land now={landed} style={[styles.mark, { backgroundColor: fill, borderColor: color.background }, status !== "done" && styles.caption]}>
      {status === "done" ? <Icon name="checkmark" size={14} color={ink} /> :
        <T variant="caption" maxFontSizeMultiplier={1.1} style={{ color: ink }}>{status === "rest" ? "Rest" : "Live"}</T>}
    </Land>
  );
}

function Vacant({ diameter }: { diameter: number }) {
  const { color } = useTheme();
  return (
    <View style={[styles.open, { width: diameter, height: diameter, borderColor: color.borderStrong }]}>
      <Icon name="plus" size={diameter > size.avatar.member ? size.icon.navigation : size.icon.action} color={color.textMuted} />
    </View>
  );
}

export function SquadRoster({ members, onMember, onOpenSeat }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const wrap = width < SQUAD_SIZE * minTouch + layout.gutter * 2 || fontScale > layout.largeText;
  const diameter = width < layout.compactWidth && !wrap ? 44 : size.avatar.member;
  return (
    <View style={styles.row}>
      {Array.from({ length: SQUAD_SIZE }, (_, i) => {
        const member = members[i];
        const name = member && nameOf(member);
        return (
          <PressScale
            key={member?.id ?? `vacant-${i}`}
            accessibilityRole="button"
            accessibilityLabel={member ? `${name}. ${descriptions[member.status]}` : "Open place. View squad"}
            onPress={() => member ? onMember(member) : onOpenSeat()}
            style={({ pressed }) => [styles.person, { width: wrap ? "33.33%" : "16.66%", opacity: pressed ? 0.7 : 1 }]}
          >
            {member ? (
              <View>
                <Avatar size={diameter} name={member.name} path={member.path} tone={member.mine ? "accent" : "raised"} />
                <PortraitMark status={member.status} landed={member.landed} />
              </View>
            ) : (
              <Vacant diameter={diameter} />
            )}
            <T variant="caption" numberOfLines={1} tone={member ? "text" : "textMuted"} style={styles.name}>
              {member ? (member.mine ? "You" : firstName(member.name)) : "Open"}
            </T>
          </PressScale>
        );
      })}
    </View>
  );
}

/** Beside each other, a line under a portrait has room for about this many letters. */
const FITS = 16;
/** From this text size on, three names no longer fit beside each other. */
const LIST = 1.5;

/** The same six on the squad's own page: large, and with what each has done today. At very large text they stand in a list. */
export function SquadPortraits({ members, onMember, onOpenSeat }: Props) {
  const { color } = useTheme();
  const list = useWindowDimensions().fontScale > LIST;
  const marks = useNameMarkLabels(members.map((m) => m.id));
  const diameter = list ? size.avatar.member : size.avatar.portrait;
  return (
    <View style={list ? styles.list : [styles.row, styles.portraits]}>
      {Array.from({ length: SQUAD_SIZE }, (_, i) => {
        const member = members[i];
        if (!member) {
          return (
            <PressScale key={`vacant-${i}`} accessibilityRole="button" accessibilityLabel="Open place. Invite someone" onPress={onOpenSeat} style={({ pressed }) => [list ? styles.line : styles.portrait, { opacity: pressed ? 0.7 : 1 }]}>
              <Vacant diameter={diameter} />
              <T variant="label" tone="textMuted">
                Open
              </T>
            </PressScale>
          );
        }
        const { id, captain, detail, status } = member;
        const name = nameOf(member);
        const done = status === "done";
        return (
          <PressScale
            key={id}
            accessibilityRole="button"
            accessibilityLabel={[name, captain && "Captain", marks[id], descriptions[status], done && detail && spoken(detail)].filter(Boolean).join(". ")}
            onPress={() => onMember(member)}
            style={({ pressed }) => [list ? styles.line : styles.portrait, { opacity: pressed ? 0.7 : 1 }]}
          >
            <View>
              <Avatar size={diameter} name={member.name} path={member.path} tone={member.mine ? "accent" : "raised"} />
              {captain ? (
                <View style={[styles.armband, list && styles.outside, { backgroundColor: color.surfaceRaised, borderColor: color.background }]}>
                  <T variant="caption" maxFontSizeMultiplier={1.1} style={styles.letter}>
                    C
                  </T>
                </View>
              ) : null}
              {done ? (
                <Land now={!!member.landed} style={[styles.check, { backgroundColor: color.accent, borderColor: color.background }]}>
                  <Icon name="checkmark" size={size.icon.detail} color={color.onAccent} />
                </Land>
              ) : null}
            </View>
            <View style={list ? styles.beside : styles.under}>
              <View style={styles.named}>
                <T variant="headline" numberOfLines={1} style={styles.shrink}>
                  {list || member.mine ? name : firstName(member.name)}
                </T>
                <NameMarks userId={id} />
              </View>
              {detail ? (
                <T variant="small" tone={done ? "accent" : "textMuted"} align={list ? undefined : "center"}>
                  {detail.length > FITS && !list ? detail.replace(SEP, "\n") : detail}
                </T>
              ) : null}
            </View>
          </PressScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", rowGap: space.md },
  person: { alignItems: "center", gap: space.inset, paddingVertical: space.xs },
  name: { maxWidth: "96%" },
  open: { borderWidth: 1, borderStyle: "dashed", borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  caption: { alignSelf: "center", right: undefined, bottom: -11, paddingVertical: 0 },
  mark: { position: "absolute", bottom: -8, right: -2, padding: 2, paddingHorizontal: 3, borderRadius: radius.pill, borderWidth: borderWidth.thick },
  portraits: { rowGap: space.lg },
  portrait: { width: "33.33%", alignItems: "center", gap: space.sm },
  under: { alignItems: "center", maxWidth: "96%" },
  list: { gap: space.md },
  line: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: size.row },
  beside: { flex: 1 },
  named: { flexDirection: "row", alignItems: "center", gap: space.xs, maxWidth: "100%" },
  shrink: { flexShrink: 1 },
  check: { position: "absolute", bottom: -3, right: -3, padding: space.xs, borderRadius: radius.pill, borderWidth: borderWidth.thick + 1 },
  armband: { position: "absolute", top: -3, left: -3, width: 26, height: 26, borderRadius: radius.pill, borderWidth: borderWidth.thick + 1, alignItems: "center", justifyContent: "center" },
  outside: { top: -8, left: -8 },
  letter: { lineHeight: 17, fontWeight: "700" },
});
