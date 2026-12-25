import { Image, View } from "react-native";
import Svg from "react-native-svg";
import { medals } from "@/theme/print-files";
import { Shapes, useOneInk } from "./print";

type Props = {
  /** The level the server reported: "bronze", "silver" or "gold". */
  level: string;
  /** Not reached yet: the same coin as a proof, in one ink. */
  reached?: boolean;
  size?: number;
};

// A struck coin. Bronze has one peak, silver two and gold three, so the level doesn't rest on color. Decorative like a
// print: the words next to it name the level, so screen readers skip it.
export function Medal({ level, reached = true, size = 56 }: Props) {
  const oneInk = useOneInk();
  const coin = medals[level as keyof typeof medals] ?? medals.gold;
  return (
    <View style={{ width: size, height: size }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {reached ? (
        <Image source={coin.small()} style={{ width: size, height: size }} accessible={false} accessibilityIgnoresInvertColors />
      ) : (
        <Svg width={size} height={size} viewBox={`0 0 ${coin.drawing().size.join(" ")}`}>
          <Shapes art={coin.drawing().art} ink={oneInk} id={level} />
        </Svg>
      )}
    </View>
  );
}
