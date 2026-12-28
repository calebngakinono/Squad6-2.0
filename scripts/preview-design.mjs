// Generate a throwaway Expo project under the ignored build/ folder. Nothing here is
// imported from the application. Only the production rendering tree and design samples run.
import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const app = join(root, "apps/mobile");
const scenario = process.argv[2];
const choices = ["train", "first", "active", "paused", "done", "pending", "rest", "missed", "returning", "new", "solo", "partial", "disconnected", "names", "loading", "offline", "error", "opening", "closing", "spring", "summer", "fall"];
if (scenario && !choices.includes(scenario)) throw Error("Choose " + choices.join(", "));
const navigation = process.argv[3];
if (navigation && (!scenario || !["current", "workout"].includes(navigation))) throw Error("Choose train current or train workout");
const workoutTab = navigation === "workout";
const preview = join(root, "build", navigation ? `tabs-${navigation}` : scenario ? "home" : "design");
const port = navigation ? (workoutTab ? 8154 : 8153) : scenario ? 8150 : 8151;
const tabFolder = navigation ? "app/(tabs)" : "app";
mkdirSync(join(preview, tabFolder), { recursive: true });
const write = (file, data) => writeFileSync(join(preview, file), data);
if (!existsSync(join(preview, "node_modules"))) symlinkSync(join(app, "node_modules"), join(preview, "node_modules"), "dir");
copyFileSync(join(app, "package.json"), join(preview, "package.json"));
// Point Expo Router at this generated project's app folder explicitly in the monorepo.
write("index.ts", `import { registerRootComponent } from "expo";
import { ExpoRoot } from "expo-router";
import { createElement } from "react";
export function App() {
  return createElement(ExpoRoot, { context: require.context("./app") });
}
registerRootComponent(App);
`);
write("app.json", JSON.stringify({ expo: {
  name: "S6 Dev", slug: "squad-six", scheme: "squadsix-dev", ios: { bundleIdentifier: "com.squadsix.app.dev" }, plugins: ["expo-router"],
} }));
write("tsconfig.json", JSON.stringify({ extends: "expo/tsconfig.base", compilerOptions: {
  paths: { "@preview/*": ["../../apps/mobile/preview/*"], "@/*": ["../../apps/mobile/src/*"], "@/assets/*": ["../../apps/mobile/assets/*"] },
} }));
write("app/_layout.tsx", `
import { Appearance } from "react-native";
import { ThemeProvider } from "@/theme/theme";
import { useBrandFonts } from "@/theme/fonts";
${navigation ? 'import { Stack } from "expo-router";' : 'import TabsLayout from "@/app/(tabs)/_layout";'}
Appearance.setColorScheme("dark");
export default function Preview() {
  const [loaded, error] = useBrandFonts();
  return loaded || error ? <ThemeProvider fontsLoaded={loaded}>${navigation ? '<Stack screenOptions={{ headerShown: false }} />' : '<TabsLayout />'}</ThemeProvider> : null;
}
`);
write(`${tabFolder}/index.tsx`, scenario ? 'export { default } from "@/app/(tabs)/index";\n' : 'export { default } from "../../../apps/mobile/preview/Showcase";\n');
const sample = (file) => readFileSync(join(app, "preview", file), "utf8");
if (navigation) {
  write("app/(tabs)/_layout.tsx", 'export { default } from "@/app/(tabs)/_layout";');
  if (workoutTab) {
    write("workout-tabs.js", sample("workout-tabs.js"));
    write("workout-header.jsx", sample("workout-header.jsx"));
  }
  const tabs = new Set(["squad", "standings", workoutTab ? "strength" : "nutrition", "social"]);
  for (const name of [...tabs, workoutTab ? "nutrition" : "strength", "profile", "settings", "workout"]) {
    const isTab = tabs.has(name);
    write(`${isTab ? tabFolder : "app"}/${name}.tsx`, `import { Destination } from "@preview/navigation";
export default function Route() {
  return <Destination name="${name}" isTab={${isTab}} workoutTab={${workoutTab}} />;
}`);
  }
} else {
  for (const tab of ["squad", "standings", "nutrition", "social"]) {
    write(`app/${tab}.tsx`, `import { Screen } from "@/components/screen";
import { SectionHeader } from "@/components/section-header";
export default function Destination() {
  return <Screen><SectionHeader title="${tab}" subtitle="Navigation sample. Return to Home for the component gallery." /></Screen>;
}`);
  }
}
write("metro.config.js", sample("metro.cjs"));
if (scenario) {
  write("home-sample", scenario);
  // Metro resolves native assets from the importing project's node_modules.
  mkdirSync(join(preview, "portraits"), { recursive: true });
  for (const number of [1, 2, 8, 7, 6, 4]) {
    const name = `face-${number}.jpg`;
    copyFileSync(join(root, "supabase/demo/media/avatars", name), join(preview, "portraits", name));
  }
  write("destinations.js", sample(navigation ? "navigation-router.js" : "destinations.js"));
  write("adapters.js", sample("home.js").replace("TRAINING_SAMPLE", scenario).replaceAll("../../../supabase/demo/media/avatars", "./portraits"));
} else {
  write("adapters.js", sample("adapters.js"));
}
console.log(`Preview prepared. Run cd ${preview} && pnpm exec expo start --localhost --dev-client --port ${port}`);
