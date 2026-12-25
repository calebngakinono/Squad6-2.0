import { useEffect, useState } from "react";
import { Dimensions, Keyboard, Platform, type KeyboardEvent } from "react-native";

// How much of the window the keyboard covers, from the bottom; 0 while it is away. iOS only: Android makes the
// window itself smaller. React Native's KeyboardAvoidingView needs the height of the header too, and keeps using
// its first estimate when a field takes focus as its screen opens, which left the button touching the keyboard.
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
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
  return height;
}
