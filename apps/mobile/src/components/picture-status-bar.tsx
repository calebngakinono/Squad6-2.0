import { useIsFocused, useNavigation, type NativeStackNavigationProp } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useTheme } from "@/theme/theme";

/** The clock and battery on a screen with a picture at its top: white over it, and like everywhere else once it has gone by. */
export function PictureStatusBar({ past }: { past: boolean }) {
  const { mode } = useTheme();
  return useInSight() ? <StatusBar style={past && mode === "light" ? "dark" : "light"} /> : null;
}

/** A screen stays mounted under the next one. A page hides it and has its own ground, but a sheet on an iPhone leaves its top in sight. */
function useInSight() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, undefined>>>();
  const focused = useIsFocused();
  const [hidden, setHidden] = useState(!focused);
  // iOS says so when a page comes over this one, and nothing when a sheet does.
  useEffect(() => navigation.addListener("transitionStart", (e) => setHidden(e.data.closing)), [navigation]);
  return focused || (Platform.OS === "ios" && !hidden);
}
