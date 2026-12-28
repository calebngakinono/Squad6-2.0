// Per-weight imports, so only the required font files are bundled (each package index pulls in all 18).
import { BarlowCondensed_600SemiBold } from "@expo-google-fonts/barlow-condensed/600SemiBold";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { BarlowCondensed_800ExtraBold } from "@expo-google-fonts/barlow-condensed/800ExtraBold";
import { BarlowCondensed_800ExtraBold_Italic } from "@expo-google-fonts/barlow-condensed/800ExtraBold_Italic";
import { Figtree_400Regular } from "@expo-google-fonts/figtree/400Regular";
import { Figtree_500Medium } from "@expo-google-fonts/figtree/500Medium";
import { Figtree_600SemiBold } from "@expo-google-fonts/figtree/600SemiBold";
import { Figtree_700Bold } from "@expo-google-fonts/figtree/700Bold";
import { useFonts } from "expo-font";
import { fontFaces } from "./tokens";

export function useBrandFonts() {
  return useFonts({
    [fontFaces.athletic["800"]]: BarlowCondensed_800ExtraBold_Italic,
    [fontFaces.display["600"]]: BarlowCondensed_600SemiBold,
    [fontFaces.display["700"]]: BarlowCondensed_700Bold,
    [fontFaces.display["800"]]: BarlowCondensed_800ExtraBold,
    [fontFaces.text["400"]]: Figtree_400Regular,
    [fontFaces.text["500"]]: Figtree_500Medium,
    [fontFaces.text["600"]]: Figtree_600SemiBold,
    [fontFaces.text["700"]]: Figtree_700Bold,
  });
}
