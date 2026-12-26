// Writes docs/asset-manifest.md from manifest.mjs:  node design/assets/docs.mjs
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { groups, prompts, statuses } from "./manifest.mjs";

export const path = "docs/asset-manifest.md";
const shared = { placement: "Placement", dimensions: "Dimensions", format: "Format", transparency: "Transparency", provenance: "Provenance" };
const row = (cells) => `| ${cells.map((c) => String(c).replaceAll("|", "\\|")).join(" | ")} |`;
const at = ({ art, sign, file, prompt }) =>
  sign ? `[icons.mjs](../design/assets/icons.mjs) \`${sign}\`` : art ? `\`assets/art/${art.replace(":", "/")}\`` : file ? `[${file.split("/").pop()}](../${file})` : prompt ? `[Prompt](#${prompt})` : "";

export function document() {
  const all = groups.flatMap((g) => g.items.map((i) => i.status ?? g.status));
  const out = [
    "# Asset manifest",
    "",
    "Written from [`design/assets/manifest.mjs`](../design/assets/manifest.mjs) by `node design/assets/docs.mjs`. Change it there. Style rules, how to draw and performance: [`design/assets/README.md`](../design/assets/README.md).",
    "",
    row(["Status", "Assets"]),
    row(["---", "---:"]),
    ...Object.entries(statuses).map(([key, words]) => row([words, all.filter((s) => s === key).length])),
    "",
  ];
  for (const g of groups) {
    out.push(`## ${g.title}`, "", g.purpose, "", row(["", ""]), row(["---", "---"]));
    out.push(...Object.entries(shared).map(([key, words]) => row([`**${words}**`, g[key]])), "");
    out.push(row(["Asset", "What it shows", "Status", "Where"]), row(["---", "---", "---", "---"]));
    for (const i of g.items) {
      const own = Object.entries(shared).filter(([key]) => i[key]).map(([key, words]) => `${words}: ${i[key]}${/[.!]$/.test(i[key]) ? "" : "."}`);
      out.push(row([i.name, [i.description, ...own].join(" "), statuses[i.status ?? g.status], at(i)]));
    }
    out.push("");
  }
  out.push("## Prompts", "", "For the artwork that code can't draw well enough. Attach the four originals in `design/assets/originals/first-light` as the style reference, make several, and check every candidate against the style rules before it goes in.", "");
  for (const [name, prompt] of Object.entries(prompts)) out.push(`### ${name}`, "", "```text", prompt, "```", "");
  return out.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(join(resolve(dirname(fileURLToPath(import.meta.url)), "../.."), path), document());
