import { connection } from "next/server";
import { Suspense } from "react";
import { AdminApp } from "@/admin/admin-app";
import { getPublicEnv, type PublicEnv } from "@/lib/env";

// Moderation: reports, flagged workouts, accounts (certify, suspend, rename), the word filter and the log.
// Everything runs in the browser as the signed-in moderator; each action is a database function that checks
// the caller is in public.moderators and logs the decision.
export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <Configured />
    </Suspense>
  );
}

// Which Supabase project to talk to is read when the page is opened, not when the site is built.
async function Configured() {
  await connection();
  let env: PublicEnv;
  try {
    env = getPublicEnv();
  } catch {
    return <p className="p-6">Moderation isn&apos;t configured here: the Supabase URL and publishable key are missing.</p>;
  }
  return <AdminApp env={env} />;
}
