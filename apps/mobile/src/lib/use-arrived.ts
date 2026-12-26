import { useNavigation, type NativeStackNavigationProp } from "expo-router";
import { useEffect, useState } from "react";

/** Longer than any page takes to slide in. For one that never says so, because a sheet lies over it, say. */
const AT_LAST = 1000;

/**
 * Whether this page of the stack has slid all the way in. A page that is full at once waits for it: what is drawn while it moves
 * makes it stumble, and what lights up or comes in would do so unseen.
 */
export function useArrived() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, undefined>>>();
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const late = setTimeout(() => setArrived(true), AT_LAST);
    const off = navigation.addListener("transitionEnd", (e) => {
      if (!e.data.closing) setArrived(true);
    });
    return () => {
      clearTimeout(late);
      off();
    };
  }, [navigation]);
  return arrived;
}
