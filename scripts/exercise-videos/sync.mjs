#!/usr/bin/env node
// Makes and uploads our own copies of the exercise videos (see apps/mobile/src/features/strength/videos.ts).
//
//   node scripts/exercise-videos/sync.mjs --encode
//       Downloads each original from wger.de and re-encodes it small for phones (568×320 H.264, silent,
//       fast start) with macOS's built-in `avconvert`. Records each copy's size in videos.json (commit it).
//
//   SUPABASE_URL=… SUPABASE_SECRET_KEY=… node scripts/exercise-videos/sync.mjs --upload
//       Uploads the copies to the public `exercise-videos` bucket of that project (run once per
//       environment: local, qa, staging, production). The secret key is server-only: pass it in the
//       environment for this one command, never commit it. Re-running is safe (files are replaced).
//
// The clips are CC BY-SA 4.0 by their wger.de authors; re-encoding only changes the format, which the
// license allows, and the app shows the credit. Bump VIDEO_VERSION in videos.ts when the encoding changes.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const manifestPath = join(root, "apps/mobile/src/features/strength/videos.json");
const versionMatch = readFileSync(join(root, "apps/mobile/src/features/strength/videos.ts"), "utf8").match(/VIDEO_VERSION = (\d+)/);
const VERSION = Number(versionMatch?.[1] ?? NaN);
const BUCKET = "exercise-videos";
const MAX_BYTES = 10 * 1024 * 1024; // the bucket's limit
const cache = join(tmpdir(), "squadsix-exercise-videos");

const args = new Set(process.argv.slice(2));
if (!args.has("--encode") && !args.has("--upload")) {
  console.error("Usage: sync.mjs --encode | --upload (see the comment at the top)");
  process.exit(2);
}
if (!Number.isInteger(VERSION)) throw new Error("VIDEO_VERSION not found in videos.ts");

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const outPath = (id) => join(cache, `${id}.v${VERSION}.mp4`);
mkdirSync(cache, { recursive: true });

function checkMp4(file) {
  const data = readFileSync(file);
  if (data.length > MAX_BYTES) throw new Error(`${file} is ${data.length} bytes, over the bucket limit`);
  if (!data.includes("avc1")) throw new Error(`${file} is not H.264`);
  if (data.indexOf("moov") > data.indexOf("mdat")) throw new Error(`${file} is not fast-start`);
}

if (args.has("--encode")) {
  if (process.platform !== "darwin") throw new Error("--encode uses macOS's avconvert");
  for (const [id, v] of Object.entries(manifest)) {
    const out = outPath(id);
    if (!existsSync(out)) {
      const src = join(cache, `${id}.source.mp4`);
      if (!existsSync(src)) {
        const res = await fetch(v.source);
        if (!res.ok) throw new Error(`${id}: download failed (${res.status})`);
        writeFileSync(src, Buffer.from(await res.arrayBuffer()));
      }
      execFileSync("avconvert", ["--source", src, "--preset", "PresetMediumQuality", "--output", out, "--replace"], { stdio: "ignore" });
    }
    checkMp4(out);
    v.hostedMb = Math.round((statSync(out).size / 1e6) * 100) / 100;
    console.log(`${id}: ${v.sourceMb} MB → ${v.hostedMb} MB`);
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Updated ${manifestPath}. Copies are in ${cache}.`);
}

if (args.has("--upload")) {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY for the project to upload to");
  console.log(`Uploading to ${new URL(url).host}`);
  for (const id of Object.keys(manifest)) {
    const file = outPath(id);
    if (!existsSync(file)) throw new Error(`${id}: no encoded copy; run --encode first`);
    checkMp4(file);
    const res = await fetch(`${url}/storage/v1/object/${BUCKET}/${id}.v${VERSION}.mp4`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "video/mp4", "x-upsert": "true", "Cache-Control": "max-age=31536000" },
      body: readFileSync(file),
    });
    if (!res.ok) throw new Error(`${id}: upload failed (${res.status}) ${await res.text()}`);
    console.log(`${id}: uploaded`);
  }
}
