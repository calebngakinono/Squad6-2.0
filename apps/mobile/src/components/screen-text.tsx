import { SEP, spoken } from "@squad-six/shared";
import { Text, type TextProps } from "react-native";
import { useTheme } from "@/theme/theme";
import type { ColorRole, TypeVariant } from "@/theme/tokens";

export type TextTone = "text" | "info" | "textSecondary" | "textMuted" | "accent" | "link" | "achievement" | "success" | "warning" | "danger" | "onAccent" | "onBoard" | "onBoardMuted";

type Props = TextProps & {
  /** Size and weight from the type scale. Default `body`. */
  variant?: TypeVariant;
  /**
   * Color role. Default `text`. `accent` is brand teal ("you": your name, your marks, your numbers);
   * `link` is for text you tap that goes somewhere or does something: body colour, underlined;
   * `achievement` is gold, for a new personal best and what was won.
   */
  tone?: TextTone;
  /** Tabular figures, so changing digits keep their width (timers, scores, ranks). */
  numeric?: boolean;
  align?: "left" | "center" | "right";
};

const toneRole: Record<TextTone, ColorRole> = {
  text: "text",
  textSecondary: "textSecondary",
  info: "info",
  textMuted: "textMuted",
  accent: "accentText",
  link: "text",
  achievement: "achievement",
  success: "success",
  warning: "warning",
  danger: "danger",
  onAccent: "onAccent",
  onBoard: "onBoard",
  onBoardMuted: "onBoardMuted",
};

/**
 * How far the already-large variants grow with the iOS text size. They start at 28–96pt, so letting
 * them triple would push a timer or a score off the screen; reading text (body, label, small…) is never
 * capped. A screen can still pass its own maxFontSizeMultiplier.
 */
const MAX_SCALE: Partial<Record<TypeVariant, number>> = { brand: 1.4, workoutTitle: 1.5, workoutCompact: 1.5, rank: 1.5, timer: 1.3, display: 1.4, sign: 1.3, title: 1.5, metric: 1.5 };

// Text that always uses the token scale and palette, so screens never hard-code type or color.
export function T({ variant = "body", tone = "text", numeric = false, align, style, maxFontSizeMultiplier, children, ...rest }: Props) {
  const t = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? MAX_SCALE[variant]}
      accessibilityLabel={typeof children === "string" && children.includes(SEP) ? spoken(children) : undefined}
      style={[
        t.text(variant),
        { color: t.color[toneRole[tone]] },
        tone === "link" && { textDecorationLine: "underline", textDecorationColor: t.color.textMuted },
        numeric && { fontVariant: ["tabular-nums"] },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
