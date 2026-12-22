import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { PressScale } from "@/components/press-scale";
import { initials, SQUAD_SIZE } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { borderWidth, layout, minTouch, radius, size, space } from "@/theme/tokens";

const descriptions = {
  done: "Workout completed", training: "Training now", rest: "Scheduled rest day",
  quiet: "No workout recorded today", unknown: "Activity unavailable",
};
export type MemberStatus = keyof typeof descriptions;
export type Portrait = { id: string; name: string | null; mine: boolean; path?: string | null; status: MemberStatus };

// A team's chosen emblem takes precedence. Without one use their initials on the D shield.
export function SquadEmblem({ name, path }: { name: string; path?: string | null }) {
  const { color } = useTheme();
  if (path) return <Avatar kind="squad" name={name} path={path} size={size.avatar.small} />;
  return (
    <View style={styles.shield} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={36} height={40} viewBox="0 0 36 40">
        <Path fill={color.info} d="m18 1 16 5v14q-1 12-16 19Q3 32 2 20V6Z" />
        <Path fill={color.surface} d="m18 3 14 4.5V20q-1 10-14 16Q5 30 4 20V7.5Z" />
        <Path fill={color.accentText} d="M6 21 18 29 30 21Q28 28 18 33Q9 28 6 21Z" />
      </Svg>
      <T style={styles.initials} maxFontSizeMultiplier={1} variant="caption">{initials(name)}</T>
    </View>
  );
}

function PortraitMark({ status }: { status: MemberStatus }) {
  const { color } = useTheme();
  if (status === "quiet" || status === "unknown") return null;
  const fill = status === "training" ? color.warning : status === "rest" ? color.info : color.accent;
  const ink = status === "done" ? color.onAccent : color.background;
  return (
    <View style={[styles.mark, { backgroundColor: fill, borderColor: color.background }, status !== "done" && styles.caption]}>
      {status === "done" ? <Icon name="checkmark" size={14} color={ink} /> :
        <T variant="caption" maxFontSizeMultiplier={1.1} style={{ color: ink }}>{status === "rest" ? "Rest" : "Live"}</T>}
    </View>
  );
}

type Props = {
  members: readonly Portrait[];
  onMember: (member: Portrait) => void;
  onOpenSeat: () => void;
};

export function SquadRoster({ members, onMember, onOpenSeat }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const { color } = useTheme();
  const wrap = width < SQUAD_SIZE * minTouch + layout.gutter * 2 || fontScale > layout.largeText;
  const diameter = width < layout.compactWidth && !wrap ? 44 : size.avatar.member;
  return (
    <View style={styles.row}>
      {Array.from({ length: SQUAD_SIZE }, (_, i) => {
        const member = members[i];
        const name = member?.mine ? "You" : member?.name?.trim() || "Member";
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
                <PortraitMark status={member.status} />
              </View>
            ) : (
              <View style={[styles.open, { width: diameter, height: diameter, borderColor: color.borderStrong }]}>
                <Icon name="plus" size={size.icon.action} color={color.textMuted} />
              </View>
            )}
            <T variant="caption" numberOfLines={1} tone={member ? "text" : "textMuted"} style={styles.name}>
              {member ? name.split(/\s+/)[0] : "Open"}
            </T>
          </PressScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  shield: { alignItems: "center", justifyContent: "center" },
  initials: { position: "absolute", top: 7 },
  row: { flexDirection: "row", flexWrap: "wrap", rowGap: space.md },
  person: { alignItems: "center", gap: space.inset, paddingVertical: space.xs },
  name: { maxWidth: "96%" },
  open: { borderWidth: 1, borderStyle: "dashed", borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  caption: { alignSelf: "center", right: undefined, bottom: -11, paddingVertical: 0 },
  mark: { position: "absolute", bottom: -8, right: -2, padding: 2, paddingHorizontal: 3, borderRadius: radius.pill, borderWidth: borderWidth.thick },
});
