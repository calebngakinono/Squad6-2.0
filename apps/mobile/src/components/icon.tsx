import { SymbolView, type SymbolViewProps } from "expo-symbols";

/** An SF Symbol name, as expo-symbols types it. */
export type SFSymbol = Extract<SymbolViewProps["name"], string>;

type Props = {
  /** An SF Symbol name ("flame.fill"). */
  name: SFSymbol;
  size?: number;
  color: string;
};

// An SF Symbol (Apple's icon set), decorative: the text next to it carries the meaning, so screen readers
// skip it. Where symbols are unavailable (Android, or a build without expo-symbols) it draws nothing.
export function Icon({ name, size = 18, color }: Props) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      type="hierarchical"
      fallback={null}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    />
  );
}
