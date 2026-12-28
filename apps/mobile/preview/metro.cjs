/* global __dirname */
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, "../..")];
const adapters = new Set(["@/features/chat/unread", "@/features/photos/api", "@/features/photos/avatars"]);
if (require("node:fs").existsSync(path.join(__dirname, "home-sample"))) {
  for (const name of ["lib/session", "lib/today", "features/onboarding/next-route", "features/squads/pending-invite",
    "features/squads/api", "features/goals/api", "features/progress/api", "features/history/api", "features/standings/api",
    "features/workout/store", "features/workout/import/store", "features/workout/use-workout", "features/strength/today", "features/strength/actions"]) {
    adapters.add("@/" + name);
  }
}
const workoutTab = require("node:fs").existsSync(path.join(__dirname, "workout-tabs.js"));
config.resolver.resolveRequest = (context, name, platform) => {
  if (workoutTab && name === "@/theme/tabs" && context.originModulePath.endsWith("app/(tabs)/_layout.tsx")) {
    return { type: "sourceFile", filePath: path.join(__dirname, "workout-tabs.js") };
  }
  if (workoutTab && name === "@/features/home/training-header") {
    return { type: "sourceFile", filePath: path.join(__dirname, "workout-header.jsx") };
  }
  if (name === "expo-router" && (context.originModulePath.endsWith("app/(tabs)/index.tsx") || context.originModulePath.includes("/features/home/"))) {
    return { type: "sourceFile", filePath: path.join(__dirname, "destinations.js") };
  }
  if (adapters.has(name) || (name === "./actions" && context.originModulePath.endsWith("exercise-card.tsx"))) {
    return { type: "sourceFile", filePath: path.join(__dirname, "adapters.js") };
  }
  return context.resolveRequest(context, name, platform);
};
module.exports = config;
