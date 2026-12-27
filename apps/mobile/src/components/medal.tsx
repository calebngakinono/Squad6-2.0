import { Image, View } from "react-native";
import { medals } from "@/theme/print-files";
import { useProofInks } from "./print";

type Props = {
  /** The level the server reported: "bronze", "silver" or "gold". */
  level: string;
  /** Not reached yet: the same coin as a proof, in one ink. */
  reached?: boolean;
  /** In points, up to 56. */
  size?: number;
};

// A struck coin. Bronze has one peak, silver two and gold three, so the level doesn't rest on color. Decorative like a
// print: the words next to it name the level, so screen readers skip it. Always a ready-made picture, because a page of
// challenges shows many. A proof is the coin's shape in the dark ink, with its light parts printed over it.
export function Medal({ level, reached = true, size = 56 }: Props) {
  const [dark, light] = useProofInks();
  const { small, proof } = medals[level as keyof typeof medals] ?? medals.gold;
  const layers: { source: number; ink?: string }[] = reached ? [{ source: small() }] : [{ source: small(), ink: dark }, { source: proof(), ink: light }];
  return (
    <View style={{ width: size, height: size }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* A coin and its proof never share a view: iOS keeps an image a stencil once it had a tint, and would fill it with the tab bar's color. */}
      {layers.map(({ source, ink }, i) => (
        <Image key={ink ? `proof ${i}` : "coin"} source={source} tintColor={ink} style={{ position: "absolute", width: size, height: size }} accessible={false} accessibilityIgnoresInvertColors />
      ))}
    </View>
  );
}
