import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

type RowProps = { divider?: boolean; inset?: boolean };

// A group of ListRows as lanes: a strong lane line opens and closes the group, hairline lanes between
// rows, no box around it. Rows reach a little past the gutter so a pressed or highlighted row has room,
// while its text lines up with the screen's content. The last row's divider is removed automatically, so
// rows can be added or hidden conditionally without touching their neighbours.
// Since 2026-12-10 the rows sit on one rounded surface card by default; `card={false}` keeps the ruled
// lanes (the live workout's step list, where the lines read like a track).
export function ListGroup({ children, card = true }: { children: ReactNode; card?: boolean }) {
  const t = useTheme();
  const rows = Children.toArray(children).filter(isValidElement) as ReactElement<RowProps>[];
  return (
    <View style={card ? [styles.card, { backgroundColor: t.color.surface }] : [styles.lanes, { borderColor: t.color.borderStrong }]}>
      {rows.map((row, i) => cloneElement(row, { inset: true, divider: i < rows.length - 1 && row.props.divider !== false }))}
    </View>
  );
}

const styles = StyleSheet.create({
  lanes: { borderTopWidth: 2, borderBottomWidth: 2, marginHorizontal: -space.sm },
  card: { borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" },
});
