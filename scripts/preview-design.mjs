// Generate a throwaway Expo project under the ignored build/ folder. Nothing here is
// imported from the application. Only the production rendering tree and design samples run.
import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const app = join(root, "apps/mobile");
const preview = join(root, "build/design");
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
write("app/index.tsx", 'export { default } from "../../../apps/mobile/preview/Showcase";\n');
for (const tab of ["squad", "standings", "nutrition", "social"]) {
  write(`app/${tab}.tsx`, `import { Screen } from "@/components/screen";
import { SectionHeader } from "@/components/section-header";
export default function Destination() {
  return <Screen><SectionHeader title="${tab}" subtitle="Navigation sample. Return to Home for the component gallery." /></Screen>;
}`);
}
const sample = (file) => readFileSync(join(app, "preview", file), "utf8");
write("metro.config.js", sample("metro.cjs"));
write("adapters.js", sample("adapters.js"));
console.log("Preview prepared. Run cd build/design && pnpm exec expo start --localhost --dev-client --port 8151");
