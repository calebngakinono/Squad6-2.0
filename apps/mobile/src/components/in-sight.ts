import { createContext, useContext, useEffect, useRef, type ComponentRef, type RefObject } from "react";
import { TextInput, type ScrollView, type View } from "react-native";
import { afterKeyboard } from "@/lib/keyboard";
import { layout, space } from "@/theme/tokens";

type Part = ComponentRef<typeof View>;
type InSight = { field: (field: Part | null) => void; part: (part: Part | null, how?: { opening: boolean }) => void };
export const InSightContext = createContext<InSight>({ field: () => {}, part: () => {} });

/** For a field to call when it gets focus or changes height: the screen keeps its label, input and message in sight. */
export const useKeepInView = () => useContext(InSightContext).field;

/**
 * For a part to call when it opens or grows: the screen scrolls just far enough to show it, or to its top if it is taller.
 * `opening` is for a page that opens at it: it is there at once, without a scroll.
 */
export const useReveal = () => useContext(InSightContext).part;

/** How far above a pinned area the content fades out: the room the last row keeps from it, so that one never fades. */
export const FADE = layout.gutter;
/** As long as a scroll takes (ms). */
const SCROLL = 350;
/** So often it looks at most, should a page not get there. */
const LOOKS = 8;
/** By then (ms) the keyboard and the footer have the room they take, and the page has come to rest. */
const SETTLED = 1500;

type Wanted = { part: Part; animated: boolean };
type Options = {
  /** Something is pinned under the page, which the content fades out over. */
  footer: boolean;
  /** Fields need help to stay in sight. */
  fields: boolean;
};

// Keeps in sight what matters on a scrolling page: the field somebody types in, and a part they opened or asked for. A page can
// change its height under a scroll that is under way, which then stops early. So it looks again once the scroll is over.
export function useInSight(scroller: RefObject<ComponentRef<typeof ScrollView> | null>, { footer, fields }: Options) {
  const typingIn = useRef<Part | null>(null);
  const wanted = useRef<Wanted | null>(null);
  const look = useRef<ReturnType<typeof setTimeout>>(undefined);
  const again = useRef<ReturnType<typeof setTimeout>>(undefined);
  const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(look.current);
      clearTimeout(again.current);
      clearTimeout(settled.current);
    },
    [],
  );

  // On iOS the keyboard lifts the footer. UIKit doesn't know of that: it scrolls to a field by itself, only as far as the line
  // that is written, and possibly after this did. So this measures the page as it is, and looks again after each move.
  const keepField = (looks = LOOKS) => {
    if (!fields) return;
    clearTimeout(look.current);
    requestAnimationFrame(() => {
      if (toField() && looks > 1) look.current = setTimeout(() => keepField(looks - 1), SCROLL);
    });
  };
  const toField = () => {
    const view = scroller.current?.getNativeScrollRef();
    const input = TextInput.State.currentlyFocusedInput();
    if (!view || !input || !view.contains(input)) return false;
    const bounds = view.getBoundingClientRect();
    const fits = (box: DOMRect) => box.height + space.sm + FADE <= bounds.height;
    // The whole field if there is room, so an error under the input is not left behind the footer.
    const whole = typingIn.current?.contains(input) ? typingIn.current.getBoundingClientRect() : undefined;
    const field = whole && fits(whole) ? whole : input.getBoundingClientRect();
    const below = field.bottom + FADE - bounds.bottom;
    const above = field.top - space.sm - bounds.top;
    // A text can be longer than the page. Whoever writes at its end sees that end; elsewhere in it UIKit follows the line.
    const delta = fits(field) ? Math.max(0, below) + Math.min(0, above) : below < bounds.height / 3 ? Math.max(0, below) : 0;
    if (Math.abs(delta) < 1) return false;
    scroller.current?.scrollTo({ y: Math.max(0, view.scrollTop + delta), animated: false });
    return true;
  };

  /** Scrolls to it if it has to, and says whether it did. */
  const show = ({ part, animated }: Wanted) => {
    const view = scroller.current?.getNativeScrollRef();
    if (!view || !view.contains(part)) return false;
    const bounds = view.getBoundingClientRect();
    const box = part.getBoundingClientRect();
    const above = box.top - space.sm - bounds.top;
    const below = box.bottom + (footer ? FADE : space.sm) - bounds.bottom;
    const delta = above < 0 ? above : Math.max(0, Math.min(above, below));
    if (Math.abs(delta) < 1) return false;
    scroller.current?.scrollTo({ y: Math.max(0, view.scrollTop + delta), animated });
    return true;
  };
  const bring = () => {
    clearTimeout(again.current);
    if (!wanted.current) return;
    afterKeyboard(() => {
      if (wanted.current && show(wanted.current)) again.current = setTimeout(bring, SCROLL);
    });
  };

  const context: InSight = {
    field: (field) => {
      typingIn.current = field;
      keepField();
    },
    part: (part, { opening } = { opening: false }) => {
      wanted.current = part && { part, animated: !opening };
      clearTimeout(settled.current);
      // A page that opens gives its header the room for it much later on a busy phone, so it waits for as long as nobody scrolls.
      if (!opening) settled.current = setTimeout(() => (wanted.current = null), SETTLED);
      bring();
    },
  };
  return {
    context,
    /** For the scroll view. Whoever scrolls or types there themselves goes where they want to. */
    follows: {
      onLayout: () => {
        keepField();
        bring();
      },
      onFocus: () => {
        wanted.current = null;
        keepField();
      },
      onScrollBeginDrag: () => {
        wanted.current = null;
        clearTimeout(look.current);
      },
    },
  };
}
