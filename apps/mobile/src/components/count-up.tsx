import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { motion } from "@/theme/tokens";
import { countable, formatCount as format } from "./countable";

/**
 * The text of a number that counts up from zero the first time it appears, and from its old value when
 * it changes. It lands exactly on the formatted value it was given (the count is presentation only; the
 * number itself always comes from the caller). Under Reduce Motion the final value shows at once.
 * `after`: how long it waits first, for a number that is still coming into view.
 */
export function useCountUp(formatted: string, { after = 0, duration = motion.duration.count }: { after?: number; duration?: number } = {}): string {
  const reduced = useReducedMotion();
  const target = countable(formatted);
  const [shown, setShown] = useState(() => (target && !reduced ? format(0, target.decimals, target.grouped) : formatted));
  const from = useRef(0);

  useEffect(() => {
    if (!target || reduced || target.value === from.current) {
      setShown(formatted);
      if (target) from.current = target.value;
      return;
    }
    const start = from.current;
    const began = Date.now() + after;
    let frame = 0;
    const tick = () => {
      const p = Math.min(1, Math.max(0, Date.now() - began) / duration);
      const eased = 1 - (1 - p) ** 3;
      if (p >= 1) {
        setShown(formatted);
        from.current = target.value;
        return;
      }
      setShown(format(start + (target.value - start) * eased, target.decimals, target.grouped));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      from.current = target.value;
    };
    // `target` is derived from `formatted`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formatted, reduced]);

  return shown;
}
