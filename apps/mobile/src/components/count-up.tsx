import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { motion } from "@/theme/tokens";
import { countable, formatCount as format } from "./countable";

/**
 * The text of a number that counts up from zero the first time it appears, and from its old value when
 * it changes. It lands exactly on the formatted value it was given (the count is presentation only; the
 * number itself always comes from the caller). Under Reduce Motion the final value shows at once.
 */
export function useCountUp(formatted: string): string {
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
    const began = Date.now();
    let frame = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - began) / motion.duration.count);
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
