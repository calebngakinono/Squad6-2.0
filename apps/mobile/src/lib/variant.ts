// Which of the three apps this is (see app.config.ts): production, staging or development. Inlined at
// build time from EXPO_PUBLIC_APP_VARIANT, like every EXPO_PUBLIC_ value. The schemes must match app.config.ts.

export type AppVariant = "production" | "staging" | "development";

export function appVariant(raw: string | undefined = process.env.EXPO_PUBLIC_APP_VARIANT): AppVariant {
  return raw === "production" || raw === "staging" ? raw : "development";
}

const SCHEMES: Record<AppVariant, string> = { production: "squadsix", staging: "squadsix-staging", development: "squadsix-dev" };

/** The URL scheme this app opens, so an invite shared from the staging app opens the staging app. */
export const appScheme = (variant: AppVariant = appVariant()) => SCHEMES[variant];
