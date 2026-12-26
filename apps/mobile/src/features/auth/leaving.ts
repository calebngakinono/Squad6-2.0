import { useNavigation, type NativeStackNavigationProp } from "expo-router";
import { useEffect } from "react";

/**
 * Empties a password as its screen closes, unless it is `inUse`: sent, or needed for the next step. Phones offer to
 * save whatever is still in the field then, including a password that was wrong or never sent.
 */
export function useClearPasswordOnLeaving(inUse: boolean, clear: () => void) {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, undefined>>>();
  useEffect(
    () =>
      navigation.addListener("transitionStart", (e) => {
        if (e.data.closing && !inUse) clear();
      }),
    [navigation, inUse, clear],
  );
}
