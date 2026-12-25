// What the app's tests need to know about the files (apps/mobile/src/theme/prints.test.ts).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { families, files } from "./build.mjs";
import { icons } from "./icons.mjs";
import * as manifest from "./docs.mjs";
import { groups, prompts } from "./manifest.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const list = (folder) => readdirSync(join(root, folder)).map((name) => `${folder}/${name}`);

/** Files that aren't what the drawings and the manifest make any more: build.mjs or docs.mjs has not run since a change. */
export const stale = () =>
  [...files(), [manifest.path, manifest.document()]].filter(([path, content]) => !existsSync(join(root, path)) || readFileSync(join(root, path), "utf8") !== content).map(([path]) => path);

/** Artwork the manifest forgets, or names although it isn't there. */
export function unlisted() {
  const items = groups.flatMap((group) => group.items);
  const real = [
    ...Object.entries(families).flatMap(([family, all]) => Object.keys(all).map((name) => `${family}:${name}`)),
    ...["photos", "seasons/first-light"].flatMap((folder) => list(`apps/mobile/assets/images/${folder}`)).filter((path) => /\.(webp|png|jpe?g)$/.test(path)),
    ...Object.keys(icons).map((name) => `sign:${name}`),
    ...Object.keys(prompts),
  ];
  const named = items.flatMap(({ art, sign, file, prompt }) => [art, sign && `sign:${sign}`, file, prompt].filter(Boolean));
  return [...real.filter((x) => !named.includes(x)), ...named.filter((x) => !real.includes(x) && !existsSync(join(root, x)))];
}

/** Every small picture with its size in pixels, read from the file itself. */
export const pictures = () =>
  Object.keys(families)
    .filter((family) => family !== "emblems")
    .flatMap((family) => list(`apps/mobile/assets/art/${family}`))
    .filter((path) => path.endsWith(".webp"))
    .map((path) => {
      const head = readFileSync(join(root, path)).subarray(24, 30);
      return { path, size: [head.readUIntLE(0, 3) + 1, head.readUIntLE(3, 3) + 1] };
    });

/** The artwork names the database gives its achievements. */
export const databaseNames = () => [
  ...new Set(list("supabase/migrations").flatMap((path) => (readFileSync(join(root, path), "utf8").match(/'(badge|award|trophy):[a-z0-9-]+'/g) ?? []).map((name) => name.slice(1, -1)))),
];
