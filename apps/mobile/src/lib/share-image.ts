import { File, Paths } from "expo-file-system";
import { useRef, useState, type ComponentRef, type RefObject } from "react";
import { Alert, type View } from "react-native";

/** A card view that can be turned into a picture. */
export type CardHandle = ComponentRef<typeof View>;

async function sharePicture(card: RefObject<CardHandle | null>, name: string) {
  try {
    const [{ captureRef }, Sharing] = await Promise.all([import("react-native-view-shot"), import("expo-sharing")]);
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert("Sharing isn't available", "This phone can't open the share sheet right now.");
      return;
    }
    const uri = await captureRef(card, { format: "png", quality: 1, result: "tmpfile" });
    const file = new File(Paths.cache, `${name.replace(/[/\\:]/g, " ")}.png`);
    await new File(uri).move(file, { overwrite: true });
    // Whoever closed the card in the meantime changed their mind.
    if (card.current) await Sharing.shareAsync(file.uri, { mimeType: "image/png", UTI: "public.png" });
  } catch {
    if (card.current) Alert.alert("Couldn't share", "Update the app and try again.");
  }
}

/**
 * One of my cards (a workout, a season recap) as a picture, out through the system share sheet (Instagram
 * Stories, Messages, Photos…). Only for my own things. `picture` goes on the view. The picture gets a name because
 * the phone's sheet, Files and AirDrop show it. The modules load on tap so an older development build without
 * them still opens; it just says sharing isn't there.
 *
 * `busy` lasts until the phone's sheet closes, because Android refuses a second request while it is open. It
 * lives with the card, so an answer that never comes can't block the next time.
 */
export function useSharePicture() {
  const picture = useRef<CardHandle>(null);
  const [busy, setBusy] = useState(false);
  const share = (name: string) => {
    setBusy(true);
    void sharePicture(picture, name).finally(() => setBusy(false));
  };
  return { picture, busy, share };
}
