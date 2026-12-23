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
const preview = join(root, scenario ? "build/home" : "build/design");
const write = (file, data) => writeFileSync(join(preview, file), data);
mkdirSync(join(preview, "app"), { recursive: true });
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
  paths: { "@/*": ["../../apps/mobile/src/*"], "@/assets/*": ["../../apps/mobile/assets/*"] },
} }));
write("app/_layout.tsx", `
import { Appearance } from "react-native";
import { ThemeProvider } from "@/theme/theme";
import { useBrandFonts } from "@/theme/fonts";
import TabsLayout from "@/app/(tabs)/_layout";
Appearance.setColorScheme("dark");
export default function Preview() {
  const [loaded, error] = useBrandFonts();
  return loaded || error ? <ThemeProvider fontsLoaded={loaded}><TabsLayout /></ThemeProvider> : null;
}
`);
write("app/index.tsx", scenario ? 'export { default } from "@/app/(tabs)/index";\n' : 'export { default } from "../../../apps/mobile/preview/Showcase";\n');
for (const tab of ["squad", "standings", "nutrition", "social"]) {
  write(`app/${tab}.tsx`, `import { Screen } from "@/components/screen";
import { SectionHeader } from "@/components/section-header";
export default function Destination() {
  return <Screen><SectionHeader title="${tab}" subtitle="Navigation sample. Return to Home for the component gallery." /></Screen>;
}`);
}
const sample = (file) => readFileSync(join(app, "preview", file), "utf8");
write("metro.config.js", sample("metro.cjs"));
if (scenario) {
  write("home-sample", scenario);
  // Metro resolves native assets from the importing project's node_modules.
  mkdirSync(join(preview, "portraits"), { recursive: true });
  for (const number of [1, 2, 8, 7, 6, 4]) {
    const name = `face-${number}.jpg`;
    copyFileSync(join(root, "supabase/demo/media/avatars", name), join(preview, "portraits", name));
  }
  write("destinations.js", sample("destinations.js"));
  write("adapters.js", sample("home.js").replace("TRAINING_SAMPLE", scenario).replaceAll("../../../supabase/demo/media/avatars", "./portraits"));
} else {
  write("adapters.js", sample("adapters.js"));
}
console.log(`Preview prepared. Run cd ${preview} && pnpm exec expo start --localhost --dev-client --port ${scenario ? 8150 : 8151}`);
