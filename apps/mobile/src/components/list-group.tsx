import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme";
import { radius } from "@/theme/tokens";

type RowProps = { divider?: boolean; inset?: boolean };

// ListRows on one rounded surface, with hairlines between them. The last row's divider is removed automatically, so
// rows can be added or hidden conditionally without touching their neighbours. A component that wraps a ListRow must
// hand `inset` and `divider` on to it, or its text sits against the edge.
export function ListGroup({ children }: { children: ReactNode }) {
  const t = useTheme();
  const rows = Children.toArray(children).filter(isValidElement) as ReactElement<RowProps>[];
  return (
    <View style={[styles.card, { backgroundColor: t.color.surface }]}>
      {rows.map((row, i) => cloneElement(row, { inset: true, divider: i < rows.length - 1 && row.props.divider !== false }))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" },
});
