// OAuth client IDs are public identifiers (they ship inside the app), not secrets.
// The iOS URL scheme (set in app.config.ts) is this client ID reversed.

/** Google Cloud OAuth client of type iOS, bundle ID com.squadsix.app. Another app variant (app.config.ts) can
 * use its own client through EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID, which app.config.ts also reads for the URL scheme. */
export const GOOGLE_IOS_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || "578612999066-rb49b7205qsndodfm4keg7njcudm86g5.apps.googleusercontent.com";

/** Google OAuth client of type Web. Needed for Google sign-in on Android only; not created yet. */
export const GOOGLE_WEB_CLIENT_ID: string | null = null;
