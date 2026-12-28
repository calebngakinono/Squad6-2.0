import { useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, Platform, type KeyboardEvent } from "react-native";

/** When the page above the keyboard has come to rest. It begins to move once it is drawn anew, a frame or two after that. */
let rests = 0;
const FRAMES = 40;

/**
 * Runs something in the next frame, or once the keyboard rests if it is moving. Until then the page above it changes its height
 * with every frame, and each change stops a scroll that is under way.
 */
export function afterKeyboard(run: () => void) {
  requestAnimationFrame(() => {
    const wait = rests - performance.now();
    if (wait > 0) setTimeout(() => afterKeyboard(run), wait);
    else run();
  });
}

// Whether the keyboard is open, and how much of the window it covers from the bottom. That is 0 on Android, which makes
// the window itself smaller. React Native's KeyboardAvoidingView needs the height of the header too, and keeps using
// its first estimate when a field takes focus as its screen opens, which left the button touching the keyboard.
export function useKeyboard(): { open: boolean; height: number } {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState(0);
  const takes = useRef(0);
  useEffect(() => {
    if (takes.current) rests = performance.now() + takes.current + FRAMES;
  }, [height]);
  useEffect(() => {
    if (Platform.OS !== "ios") {
      const subs = [Keyboard.addListener("keyboardDidShow", () => setOpen(true)), Keyboard.addListener("keyboardDidHide", () => setOpen(false))];
      return () => subs.forEach((s) => s.remove());
    }
    let current = 0;
    const cover = (event: KeyboardEvent, next: number) => {
      if (next === current) return;
      current = next;
      takes.current = event.duration;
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
