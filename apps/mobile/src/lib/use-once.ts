import { useEffect, useEffectEvent } from "react";
import { Easing, useReducedMotion, useSharedValue, withDelay, withTiming, type EasingFunction } from "react-native-reanimated";

type Options = {
  /** Waits for this. */
  now?: boolean;
  /** For a picture: there from the start. */
  still?: boolean;
  easing?: EasingFunction;
};

/** From 0 to 1, once, when this first shows. There at once for someone who asked for less motion. */
export function useOnce(delay: number, duration: number, { now = true, still = false, easing = Easing.out(Easing.quad) }: Options = {}) {
  const calm = useReducedMotion() || still;
  const value = useSharedValue(calm ? 1 : 0);
  // Only the first time: a squad that grows doesn't light its lamps again.
  const start = useEffectEvent(() => {
    if (!calm) value.set(withDelay(delay, withTiming(1, { duration, easing })));
  });
  useEffect(() => {
    if (now) start();
  }, [now]);
  return value;
}
