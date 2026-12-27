import { Image, View } from "react-native";
import { medals } from "@/theme/print-files";
import { usePaper } from "./print";

type Props = {
  /** The level the server reported: "bronze", "silver" or "gold". */
  level: string;
  /** Not reached yet: the same coin as a first proof, in one ink. */
  reached?: boolean;
  /** In points, up to 56. */
  size?: number;
};

// A struck coin. Bronze has one peak, silver two and gold three, so the level doesn't rest on color. Decorative like a
// print: the words next to it name the level, so screen readers skip it. Always a ready-made picture, because a page of
// challenges shows many.
export function Medal({ level, reached = true, size = 56 }: Props) {
  const paper = usePaper();
  const { small, proof } = medals[level as keyof typeof medals] ?? medals.gold;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={reached ? small() : proof[paper]()} style={{ width: size, height: size }} accessible={false} accessibilityIgnoresInvertColors />
    </View>
  );
}
