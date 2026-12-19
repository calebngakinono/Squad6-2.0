import { savedSpotSchema, type Spot } from "@squad-six/shared";
import * as SecureStore from "expo-secure-store";

// A place's coordinates live only on this phone, in the keychain, never on the server. Reinstalling the app or
// changing phones means saving the spot again.

const key = (placeId: string) => `squadsix.place_spot.v1.${placeId}`;

export async function loadSpot(placeId: string): Promise<Spot | null> {
  try {
    const raw = await SecureStore.getItemAsync(key(placeId));
    const parsed = raw ? savedSpotSchema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function saveSpot(placeId: string, spot: Spot): Promise<void> {
  await SecureStore.setItemAsync(key(placeId), JSON.stringify(savedSpotSchema.parse(spot)));
}

export async function forgetSpot(placeId: string): Promise<void> {
  await SecureStore.deleteItemAsync(key(placeId)).catch(() => undefined);
}

export type Reading = Spot & { mocked: boolean };
export type ReadingResult = { ok: true; reading: Reading } | { ok: false; reason: "denied" | "unavailable" };

/**
 * One location reading. Asks for permission only when `ask` is true (the athlete is saving a spot); at
 * workout start it never asks, it just skips. The module loads on use, so an older development build without
 * it still runs: it reports "unavailable".
 */
export async function readLocation(ask: boolean): Promise<ReadingResult> {
  try {
    const Location = await import("expo-location");
    const current = await Location.getForegroundPermissionsAsync();
    const granted = current.granted || (ask && current.canAskAgain && (await Location.requestForegroundPermissionsAsync()).granted);
    if (!granted) return { ok: false, reason: "denied" };
    const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return {
      ok: true,
      reading: { latitude: fix.coords.latitude, longitude: fix.coords.longitude, accuracy: fix.coords.accuracy ?? null, mocked: !!fix.mocked },
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}
