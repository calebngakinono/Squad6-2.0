import type { ConfigContext, ExpoConfig } from "expo/config";

// One codebase, three installable apps that can sit side by side on one phone (2026-12-08):
//   production  "Squad Six"   com.squadsix.app          → production Supabase and website
//   staging     "S6 Staging"  com.squadsix.app.staging  → staging (TestFlight testers try changes here first)
//   development "S6 Dev"      com.squadsix.app.dev      → whatever .env.local points at, code from Metro
// The variant comes from EXPO_PUBLIC_APP_VARIANT, set per build profile in eas.json (and read by the app at
// runtime in src/lib/variant.ts, which must list the same schemes). Each needs its own bundle ID, so each is
// a separate app in App Store Connect, with its own URL scheme so links open the right one. Everything
// else comes from app.json.

type Variant = "production" | "staging" | "development";

const VARIANTS: Record<Variant, { name: string; suffix: string; scheme: string; icon: string }> = {
  production: { name: "Squad Six", suffix: "", scheme: "squadsix", icon: "./assets/images/icon.png" },
  staging: { name: "S6 Staging", suffix: ".staging", scheme: "squadsix-staging", icon: "./assets/images/icon-staging.png" },
  development: { name: "S6 Dev", suffix: ".dev", scheme: "squadsix-dev", icon: "./assets/images/icon-dev.png" },
};

const DEFAULT_GOOGLE_IOS_CLIENT_ID = "578612999066-rb49b7205qsndodfm4keg7njcudm86g5.apps.googleusercontent.com";

export default ({ config }: ConfigContext): ExpoConfig => {
  const raw = process.env.EXPO_PUBLIC_APP_VARIANT;
  const variant: Variant = raw === "production" || raw === "staging" ? raw : "development";
  const v = VARIANTS[variant];
  // Google ties an iOS client to one bundle ID; a variant can use its own via EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID.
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
    ios: { ...config.ios, bundleIdentifier: `com.squadsix.app${v.suffix}` },
    android: { ...config.android, package: `com.squadsix.app${v.suffix}` },
    plugins,
  };
};
