// The Appearance setting: dark by default (Squad Night), or light, or follow the phone. Pure, so it is
// unit-tested; appearance.ts applies and stores it.

export type AppearanceChoice = "system" | "light" | "dark";

export const APPEARANCE_CHOICES: { value: AppearanceChoice; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
];

/** A stored value, or "dark" (the default: Squad Night is the app's look) when there is none or it is unknown. */
export function parseAppearance(raw: string | null | undefined): AppearanceChoice {
  return raw === "light" || raw === "system" ? raw : "dark";
}

/** What React Native's Appearance.setColorScheme takes: "unspecified" follows the phone again. */
export function colorSchemeOverride(choice: AppearanceChoice): "light" | "dark" | "unspecified" {
  return choice === "system" ? "unspecified" : choice;
}
