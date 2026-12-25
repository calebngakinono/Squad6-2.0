import { File, Paths } from "expo-file-system";
import type { ComponentRef, RefObject } from "react";
import { Alert, type View } from "react-native";
import { haptic } from "@/lib/haptics";

/** A card view that can be turned into a picture. */
export type CardHandle = ComponentRef<typeof View>;

/**
 * One of my cards (a workout result, a season recap) as a picture, out through the system share sheet
 * (Instagram Stories, Messages, Photos…). Only for my own things. The modules load on tap so an older
 * development build without them still opens; it just says sharing isn't there. The phone's sheet, Files and
 * AirDrop show what the picture is called, so it gets a name.
 */
export async function shareCardImage(ref: RefObject<CardHandle | null>, name: string) {
  if (!ref.current) return;
  haptic.tap();
  try {
    const [{ captureRef }, Sharing] = await Promise.all([import("react-native-view-shot"), import("expo-sharing")]);
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert("Sharing isn't available", "This phone can't open the share sheet right now.");
      return;
    }
    const uri = await captureRef(ref, { format: "png", quality: 1, result: "tmpfile" });
    const file = new File(Paths.cache, `${name.replace(/[/\\:]/g, " ")}.png`);
    await new File(uri).move(file, { overwrite: true });
    await Sharing.shareAsync(file.uri, { mimeType: "image/png", UTI: "public.png" });
  } catch {
    Alert.alert("Couldn't share", "Update the app and try again.");
  }
}
