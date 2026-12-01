#!/usr/bin/env node
// Uploads the staging demo photos (supabase/demo/media: CC0 stock) for the demo data in
// supabase/demo/staging-demo.sql: profile pictures of 9 demo athletes and the photos of their Social posts.
// Paths match the SQL (each demo athlete's id is md5('squadsix-demo-user-<squad>-<n>')). STAGING ONLY.
//
//   SUPABASE_URL=https://<staging>.supabase.co SUPABASE_SECRET_KEY=<staging secret key> node scripts/demo-media/upload.mjs
//
// Safe to run again (files are replaced). Run the demo SQL too; order doesn't matter.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const media = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "supabase", "demo", "media");
const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY for STAGING");
if (/btdzotekygtgckeswayr/.test(url)) throw new Error("This is the production project. Demo photos are for staging only.");

/** The demo athlete's id, as the SQL makes it: md5 text formatted as a uuid. */
function demoUser(squad, n) {
  const h = createHash("md5").update(`squadsix-demo-user-${squad}-${n}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// Same as demo_faces and demo_posts in staging-demo.sql.
const faces = [[8, 1, 1], [8, 2, 2], [8, 3, 3], [8, 4, 4], [8, 5, 5], [1, 1, 6], [1, 2, 7], [1, 3, 8], [1, 4, 9]];
const posts = [[8, 1, 1], [8, 2, 2], [1, 1, 3], [1, 2, 4], [8, 3, 5], [1, 3, 6], [8, 4, 7], [1, 4, 8]];

const files = [
  ...faces.map(([s, p, n]) => ({ bucket: "avatars", path: `${demoUser(s, p)}/demo-face-${n}.jpg`, file: join(media, "avatars", `face-${n}.jpg`) })),
  ...posts.map(([s, p, n]) => ({ bucket: "social-media", path: `${demoUser(s, p)}/demo-post-${n}.jpg`, file: join(media, "posts", `post-${n}.jpg`) })),
];

console.log(`Uploading ${files.length} demo photos to ${new URL(url).host}`);
for (const f of files) {
  const res = await fetch(`${url}/storage/v1/object/${f.bucket}/${f.path}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "image/jpeg", "x-upsert": "true" },
    body: readFileSync(f.file),
  });
  if (!res.ok) throw new Error(`${f.bucket}/${f.path}: ${res.status} ${await res.text()}`);
  console.log(`${f.bucket}/${f.path}: uploaded`);
}
