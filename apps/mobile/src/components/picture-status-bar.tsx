import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "@/theme/theme";

/** The clock and battery on a screen with a picture at its top: white over it, and like everywhere else once it has gone by. */
export function PictureStatusBar({ past }: { past: boolean }) {
  const { mode } = useTheme();
  // A screen stays mounted under the next one, which has its own ground.
  return useIsFocused() ? <StatusBar style={past && mode === "light" ? "dark" : "light"} /> : null;
}
