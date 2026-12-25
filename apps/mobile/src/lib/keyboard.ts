import { useEffect, useState } from "react";
import { Dimensions, Keyboard, Platform, type KeyboardEvent } from "react-native";

// Whether the keyboard is open, and how much of the window it covers from the bottom. That is 0 on Android, which makes
// the window itself smaller. React Native's KeyboardAvoidingView needs the height of the header too, and keeps using
// its first estimate when a field takes focus as its screen opens, which left the button touching the keyboard.
export function useKeyboard(): { open: boolean; height: number } {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "ios") {
      const subs = [Keyboard.addListener("keyboardDidShow", () => setOpen(true)), Keyboard.addListener("keyboardDidHide", () => setOpen(false))];
      return () => subs.forEach((s) => s.remove());
    }
    let current = 0;
    const cover = (event: KeyboardEvent, next: number) => {
      if (next === current) return;
      current = next;
      Keyboard.scheduleLayoutAnimation(event);
      setHeight(next);
    };
    const subs = [
      Keyboard.addListener("keyboardWillChangeFrame", (event) => {
        const { height: own, screenY } = event.endCoordinates;
        // With Prefer Cross-Fade Transitions on, a closing keyboard is reported as an empty frame at the top.
        cover(event, own === 0 ? 0 : Math.max(0, Dimensions.get("window").height - screenY));
      }),
      Keyboard.addListener("keyboardWillHide", (event) => cover(event, 0)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return { open: open || height > 0, height };
}
