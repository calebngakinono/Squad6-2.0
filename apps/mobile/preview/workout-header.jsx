// The regular header is untouched when the comparison slot is empty.
import { router } from "expo-router";
import { useWindowDimensions } from "react-native";
import { TrainingHeader as Header } from "@/features/home/training-header.tsx";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space, layout } from "@/theme/tokens";

export function TrainingHeader(props) {
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  return <Header {...props} brandAction={
    <PressScale accessibilityRole="button" accessibilityLabel="Nutrition" onPress={() => router.push("/nutrition")}
      style={({ pressed }) => ({
        backgroundColor: pressed ? color.surfacePressed : color.surfaceSunken,
        flexDirection: "row", alignItems: "center", justifyContent: "center",
        gap: space.xs, borderRadius: radius.pill, minWidth: minTouch, minHeight: minTouch, paddingHorizontal: space.inset,
      })}>
      <Icon name="fork.knife" size={18} color={color.accentText} />
      {fontScale <= layout.largeText && <T variant="meta">Nutrition</T>}
    </PressScale>
  } />;
}
