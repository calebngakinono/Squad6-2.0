import type { ConfigContext, ExpoConfig } from "expo/config";

// One codebase, three installable apps that can sit side by side on one phone (2026-12-08):
//   production  "Squad Six"   com.squadsix.app.prod  → production Supabase and website (a new App Store Connect app)
//   staging     "S6 Staging"  com.squadsix.app       → staging (the TestFlight app testers already had)
//   development "S6 Dev"      com.squadsix.app.dev   → whatever .env.local points at, code from Metro
// Caleb chose to keep the existing TestFlight app for staging and give production a new one. A bundle ID can't
// change once the app is on the App Store, so com.squadsix.app.prod is permanent after the first release.
// The variant comes from EXPO_PUBLIC_APP_VARIANT, set per build profile in eas.json (and read by the app at
// runtime in src/lib/variant.ts, which must list the same schemes and bundle IDs). Each needs its own bundle ID, so each is
// a separate app in App Store Connect, with its own URL scheme so links open the right one. Everything
// else comes from app.json.

type Variant = "production" | "staging" | "development";

const VARIANTS: Record<Variant, { name: string; bundle: string; scheme: string; icon: string }> = {
  production: { name: "Squad Six", bundle: "com.squadsix.app.prod", scheme: "squadsix", icon: "./assets/images/icon.png" },
  staging: { name: "S6 Staging", bundle: "com.squadsix.app", scheme: "squadsix-staging", icon: "./assets/images/icon-staging.png" },
  development: { name: "S6 Dev", bundle: "com.squadsix.app.dev", scheme: "squadsix-dev", icon: "./assets/images/icon-dev.png" },
};

const DEFAULT_GOOGLE_IOS_CLIENT_ID = "578612999066-rb49b7205qsndodfm4keg7njcudm86g5.apps.googleusercontent.com";

export default ({ config }: ConfigContext): ExpoConfig => {
  const raw = process.env.EXPO_PUBLIC_APP_VARIANT;
  const variant: Variant = raw === "production" || raw === "staging" ? raw : "development";
  const v = VARIANTS[variant];
  // Google ties an iOS client to one bundle ID (the default is com.squadsix.app, now staging); another variant
  // uses its own via EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.
  const googleClient = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || DEFAULT_GOOGLE_IOS_CLIENT_ID;
  const googleScheme = `com.googleusercontent.apps.${googleClient.replace(".apps.googleusercontent.com", "")}`;
  const plugins = (config.plugins ?? []).map((p) =>
    Array.isArray(p) && p[0] === "@react-native-google-signin/google-signin" ? [p[0], { ...p[1], iosUrlScheme: googleScheme }] : p,
  ) as ExpoConfig["plugins"];
  return {
    ...config,
    name: v.name,
    slug: config.slug ?? "squad-six",
    scheme: v.scheme,
    icon: v.icon,
    ios: { ...config.ios, bundleIdentifier: v.bundle },
    android: { ...config.android, package: v.bundle },
    plugins,
  };
};
