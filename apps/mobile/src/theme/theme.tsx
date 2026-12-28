import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, useColorScheme, type TextStyle } from "react-native";
import { borderWidth, elevation, medal, palette, resolveTextStyle, type, type Elevation, type ElevationLevel, type Palette, type TypeVariant } from "./tokens";

// Set by <Field>: everything inside draws on the floodlit field instead of the everyday ground.
const FieldContext = createContext(false);

/**
 * The floodlit field, for identity moments (onboarding, Home, a finished workout, the standings). Every themed
 * component inside reads the field palette, so screens opt in by wrapping, not by restyling.
 */
export function Field({ children, on = true }: { children: ReactNode; on?: boolean }) {
  return <FieldContext.Provider value={on}>{children}</FieldContext.Provider>;
}

// Whether the brand font finished loading. False means the system font is used (still fully styled).
const FontsLoadedContext = createContext(false);
// The phone's Bold Text setting (iOS Settings > Accessibility > Display & Text Size). The brand fonts don't
// follow it by themselves, so text styles read it here.
const BoldTextContext = createContext(false);

/** Wrap the app once (app/_layout.tsx) after fonts loaded or failed. */
export function ThemeProvider({ fontsLoaded, children }: { fontsLoaded: boolean; children: ReactNode }) {
  const [bold, setBold] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isBoldTextEnabled().then(
      (on) => live && setBold(on),
      () => {},
    );
    const sub = AccessibilityInfo.addEventListener("boldTextChanged", setBold);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return (
    <FontsLoadedContext.Provider value={fontsLoaded}>
      <BoldTextContext.Provider value={bold}>{children}</BoldTextContext.Provider>
    </FontsLoadedContext.Provider>
  );
}

export type Theme = {
  /** "field" inside <Field>: the floodlit black, the same in light and dark. */
  mode: "light" | "dark" | "field";
  color: Palette;
  /** The first three places. */
  medal: Record<1 | 2 | 3, string>;
  elevation: Record<ElevationLevel, Elevation>;
  fontsLoaded: boolean;
  /** A type-scale style that uses the brand font when it loaded. */
  text: (variant: TypeVariant) => TextStyle;
};

/** Everything a component needs to style itself for the current appearance. */
export function useTheme(): Theme {
  const field = useContext(FieldContext);
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const mode = field ? "field" : scheme;
  const fontsLoaded = useContext(FontsLoadedContext);
  const bold = useContext(BoldTextContext);
  return {
    mode,
    color: palette[mode],
    medal: medal[mode],
    elevation: elevation[mode],
    fontsLoaded,
    text: (variant) => resolveTextStyle(type[variant], fontsLoaded, bold),
  };
}

/** Converts an elevation token into view styles (soft shadow in light mode, hairline in dark mode). */
export function elevationStyle(level: Elevation, color: Palette) {
  return {
    ...(level.shadow ? { boxShadow: level.shadow } : null),
    ...(level.outline ? { borderWidth: borderWidth.thin, borderColor: color.border } : null),
  };
}
