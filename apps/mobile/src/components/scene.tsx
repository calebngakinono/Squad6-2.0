import { View } from "react-native";
import { scenes } from "@/theme/print-files";
import type { Drawing } from "@/theme/prints";
import { Block } from "./print";

export type SceneName = keyof typeof scenes;

// One of Squad Six's wide scenes (design/assets) for a page that has nothing on it yet. It takes the width it gets, 5:3.
// Decorative: the words below it say what is missing, so screen readers skip it.
export function Scene({ name }: { name: SceneName }) {
  const drawing: Drawing = scenes[name].drawing();
  return (
    <View style={{ aspectRatio: 5 / 3 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Block drawing={drawing} />
    </View>
  );
}
