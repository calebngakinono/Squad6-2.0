"use client";

import type { Database } from "@squad-six/shared";
import { createBrowserClient } from "@supabase/ssr";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { PublicEnv } from "@/lib/env";

// The moderation page. Plain on purpose: it's a tool for the team, not part of the product. Every read and
// every decision is a mod_* database function, which refuses anyone not in public.moderators and logs what
// was done (supabase/migrations/20261215010000_moderation.sql).

type Db = SupabaseClient<Database>;
type Fns = Database["public"]["Functions"];
type Report = Fns["mod_reports"]["Returns"][number];
type Account = Fns["mod_search_accounts"]["Returns"][number];
type Workout = Fns["mod_workouts"]["Returns"][number];
type Term = Fns["mod_blocked_terms"]["Returns"][number];
type LogRow = Fns["mod_log"]["Returns"][number];
type Overview = Fns["mod_overview"]["Returns"][number];

const TABS = ["Reports", "Workouts", "Accounts", "Word filter", "Log"] as const;
type Tab = (typeof TABS)[number];

const KIND_LABEL: Record<string, string> = {
  social_post: "Social post",
  social_comment: "Social comment",
  chat: "Squad chat message",
  dm: "Direct message",
  profile_photo: "Profile picture",
  squad_photo: "Squad picture",
  squad_rule: "Squad rule",
};

// Which database this page is talking to, so nobody removes production content thinking it's staging.
const PROJECTS: Record<string, string> = {
  btdzotekygtgckeswayr: "PRODUCTION",
  icaqluzeicjlflumjqng: "Staging",
};

function environmentName(url: string): string {
  const ref = url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  if (ref) return PROJECTS[ref] ?? `Supabase project ${ref}`;
  return "Local";
}

function errorText(e: unknown): string {
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string") return e.message;
  return String(e);
}

const when = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString() : "");

const btn = "rounded-md border border-white/20 px-3 py-1.5 text-sm hover:bg-white/10 disabled:opacity-40";
const btnDanger = "rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-40";
const btnGo = "rounded-md bg-teal-500 px-3 py-1.5 text-sm font-medium text-black hover:bg-teal-400 disabled:opacity-40";
const input = "rounded-md border border-white/20 bg-black/40 px-3 py-1.5 text-sm";

export function AdminApp({ env }: { env: PublicEnv }) {
  const supabase = useMemo<Db>(() => createBrowserClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY), [env]);
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isModerator, setIsModerator] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    supabase.rpc("is_moderator").then(({ data }) => active && setIsModerator(data === true));
    return () => {
      active = false;
    };
  }, [supabase, session]);

  const envName = environmentName(env.NEXT_PUBLIC_SUPABASE_URL);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Squad Six moderation</h1>
        <span className={`rounded px-2 py-1 text-xs font-bold ${envName === "PRODUCTION" ? "bg-red-600 text-white" : "bg-yellow-400 text-black"}`}>
          {envName}
        </span>
      </header>
      {session === undefined ? (
        <p>Loading…</p>
      ) : !session ? (
        <SignIn supabase={supabase} />
      ) : isModerator === null ? (
        <p>Checking your account…</p>
      ) : !isModerator ? (
        <div className="space-y-3">
          <p>
            {session.user.email} isn&apos;t a moderator on this environment. A moderator is added in the SQL editor (see
            docs/deployment.md, &quot;Moderation&quot;).
          </p>
          <button className={btn} onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      ) : (
        <Dashboard supabase={supabase} email={session.user.email ?? ""} />
      )}
    </div>
  );
}

function SignIn({ supabase }: { supabase: Db }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<{ error: unknown }>) {
    setBusy(true);
    setMessage(null);
    const { error } = await fn();
    if (error) setMessage(errorText(error));
    setBusy(false);
  }

  return (
    <div className="max-w-sm space-y-4">
      <p className="text-sm text-white/70">Sign in with your Squad Six account. Only moderators can use this page.</p>
      <input className={`${input} w-full`} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className={`${input} w-full`} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <button className={btnGo} disabled={busy || !email || !password} onClick={() => run(() => supabase.auth.signInWithPassword({ email, password }))}>
          Sign in
        </button>
        <button
          className={btn}
          disabled={busy || !email}
          onClick={() =>
            run(async () => {
              const r = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
              if (!r.error) setCodeSent(true);
              return r;
            })
          }
        >
          Email me a code instead
        </button>
      </div>
      {codeSent && (
        <div className="flex gap-2">
          <input className={input} inputMode="numeric" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className={btnGo} disabled={busy || code.length < 6} onClick={() => run(() => supabase.auth.verifyOtp({ email, token: code, type: "email" }))}>
            Verify
          </button>
        </div>
      )}
      {message && <p className="text-sm text-red-400">{message}</p>}
    </div>
  );
}

function Dashboard({ supabase, email }: { supabase: Db; email: string }) {
  const [tab, setTab] = useState<Tab>("Reports");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    let active = true;
    supabase.rpc("mod_overview").then(({ data }) => active && setOverview(data?.[0] ?? null));
    return () => {
      active = false;
    };
  }, [supabase, refreshKey]);

  const openReports = overview ? overview.social + overview.chat + overview.dm + overview.profile_photos + overview.squad_photos + overview.squad_rules : 0;
  const badge: Partial<Record<Tab, number>> = { Reports: openReports, Workouts: overview?.workouts ?? 0 };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-white/70">
        <span>
          Signed in as {overview?.moderator_name ?? ""} ({email}) · {overview?.suspended ?? 0} suspended account(s)
        </span>
        <span className="flex gap-2">
          <button className={btn} onClick={refresh}>
            Refresh
          </button>
          <button className={btn} onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </span>
      </div>
      <nav className="mb-6 flex flex-wrap gap-2 border-b border-white/15 pb-3">
        {TABS.map((t) => (
          <button key={t} className={`${btn} ${tab === t ? "bg-white/15" : ""}`} onClick={() => setTab(t)}>
            {t}
            {badge[t] ? <span className="ml-2 rounded-full bg-red-600 px-2 text-xs text-white">{badge[t]}</span> : null}
          </button>
        ))}
      </nav>
      {tab === "Reports" && <Reports supabase={supabase} refreshKey={refreshKey} onChange={refresh} />}
      {tab === "Workouts" && <Workouts supabase={supabase} refreshKey={refreshKey} onChange={refresh} />}
      {tab === "Accounts" && <Accounts supabase={supabase} refreshKey={refreshKey} onChange={refresh} />}
      {tab === "Word filter" && <WordFilter supabase={supabase} refreshKey={refreshKey} onChange={refresh} />}
      {tab === "Log" && <Log supabase={supabase} refreshKey={refreshKey} />}
    </div>
  );
}

type PanelProps = { supabase: Db; refreshKey: number; onChange: () => void };

/** Loads rows from a mod_* function whenever the page refreshes. */
function useRows<T>(load: () => PromiseLike<{ data: T[] | null; error: unknown }>, reloadKey: string | number) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    load().then(({ data, error: e }) => {
      if (!active) return;
      setError(e ? errorText(e) : null);
      setRows(data ?? []);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload on refresh only
  }, [reloadKey]);
  return { rows, error };
}

function Reports({ supabase, refreshKey, onChange }: PanelProps) {
  const { rows, error } = useRows<Report>(() => supabase.rpc("mod_reports"), refreshKey);
  if (error) return <p className="text-red-400">{error}</p>;
  if (!rows) return <p>Loading…</p>;
  if (rows.length === 0) return <p className="text-white/70">No open reports.</p>;
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <ReportCard key={`${r.kind}:${r.target_id}:${r.media_path ?? ""}`} supabase={supabase} report={r} onChange={onChange} />
      ))}
    </div>
  );
}

function ReportCard({ supabase, report: r, onChange }: { supabase: Db; report: Report; onChange: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!r.media_bucket || !r.media_path) return;
    let active = true;
    supabase.storage
      .from(r.media_bucket)
      .createSignedUrl(r.media_path, 600)
      .then(({ data }) => active && setImageUrl(data?.signedUrl ?? null));
    return () => {
      active = false;
    };
  }, [supabase, r.media_bucket, r.media_path]);

  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
      onChange();
    } catch (e) {
      setMessage(errorText(e));
    }
    setBusy(false);
  }

  const keep = () =>
    act(async () => {
      const { error } = await supabase.rpc("mod_dismiss_reports", { kind: r.kind, target: r.target_id, note });
      if (error) throw error;
    });

  const remove = () => {
    if (!window.confirm(`Remove this ${KIND_LABEL[r.kind]?.toLowerCase() ?? "item"} for everyone, its author included?`)) return;
    return act(async () => {
      const { data, error } = await supabase.rpc("mod_remove_content", { kind: r.kind, target: r.target_id, note });
      if (error) throw error;
      // Delete the files that belonged to it.
      const files = (Array.isArray(data) ? data : []) as { bucket: string; path: string }[];
      for (const f of files) await supabase.storage.from(f.bucket).remove([f.path]);
    });
  };

  const suspend = () => {
    const reason = window.prompt(`Suspend ${r.author_name ?? "this account"}? They can still read, but not post, comment, like or message. Reason:`, note);
    if (reason === null) return;
    return act(async () => {
      const { error } = await supabase.rpc("mod_set_suspended", { target: r.author_id, suspended: true, reason });
      if (error) throw error;
    });
  };

  return (
    <article className="rounded-lg border border-white/15 p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <strong>{KIND_LABEL[r.kind] ?? r.kind}</strong>
        <span className="rounded bg-red-600/80 px-2 text-xs text-white">
          {r.report_count} report{r.report_count === 1 ? "" : "s"}
        </span>
        {r.hidden && <span className="rounded bg-yellow-500 px-2 text-xs text-black">Hidden by reports</span>}
        {r.removed && <span className="rounded bg-white/20 px-2 text-xs">Already removed or changed</span>}
        <span className="text-white/60">
          by {r.author_name ?? "unknown"} · {r.context} · last reported {when(r.last_reported)}
        </span>
      </div>
      {r.content && <p className="mb-2 whitespace-pre-wrap rounded bg-black/40 p-3">{r.content}</p>}
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not a site asset
        <img src={imageUrl} alt="Reported picture" className="mb-2 max-h-72 rounded" />
      )}
      {r.reasons.length > 0 && <p className="mb-2 text-sm text-white/70">Reasons: {r.reasons.join(" · ")}</p>}
      <p className="mb-3 text-xs text-white/40">
        Author id {r.author_id} · item {r.target_id}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input className={`${input} min-w-64 flex-1`} placeholder="Note for the log (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className={btn} disabled={busy} onClick={keep}>
          Keep it, close reports
        </button>
        <button className={btnDanger} disabled={busy} onClick={remove}>
          Remove for everyone
        </button>
        <button className={btn} disabled={busy || !r.author_id} onClick={suspend}>
          Suspend author
        </button>
      </div>
      {message && <p className="mt-2 text-sm text-red-400">{message}</p>}
    </article>
  );
}

function Workouts({ supabase, refreshKey, onChange }: PanelProps) {
  const { rows, error } = useRows<Workout>(() => supabase.rpc("mod_workouts"), refreshKey);
  if (error) return <p className="text-red-400">{error}</p>;
  if (!rows) return <p>Loading…</p>;
  if (rows.length === 0) return <p className="text-white/70">No workouts waiting for review.</p>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-white/70">Workouts scoring flagged for a person to check. Accepting or rejecting re-scores the athlete&apos;s day.</p>
      {rows.map((w) => (
        <WorkoutCard key={w.session_id} supabase={supabase} workout={w} onChange={onChange} />
      ))}
    </div>
  );
}

function WorkoutCard({ supabase, workout: w, onChange }: { supabase: Db; workout: Workout; onChange: () => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function decide(decision: "accepted" | "rejected") {
    setBusy(true);
    setMessage(null);
    const { error } = await supabase.rpc("mod_review_workout", { target: w.session_id, decision, reason });
    if (error) setMessage(errorText(error));
    else onChange();
    setBusy(false);
  }

  return (
    <article className="rounded-lg border border-white/15 p-4 text-sm">
      <p className="mb-1">
        <strong>{w.athlete}</strong> · {w.activity} · {w.active_minutes} min · {w.local_date}
      </p>
      <p className="mb-1 text-white/80">Flagged because: {w.flagged_because ?? "not given"}</p>
      <p className="mb-3 text-white/60">
        GPS {w.gps_km ?? "–"} km (thrown out {w.gps_km_thrown_out ?? "–"} km, coverage {w.gps_coverage ?? "–"}) · steps {w.steps ?? "–"} ·
        Health app {w.health_app_source ?? "–"} · flagged {when(w.flagged_at)}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input className={`${input} min-w-64 flex-1`} placeholder="Reason (required, shown in the log)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button className={btnGo} disabled={busy || !reason.trim()} onClick={() => decide("accepted")}>
          Accept
        </button>
        <button className={btnDanger} disabled={busy || !reason.trim()} onClick={() => decide("rejected")}>
          Reject
        </button>
      </div>
      {message && <p className="mt-2 text-red-400">{message}</p>}
    </article>
  );
}

function Accounts({ supabase, refreshKey, onChange }: PanelProps) {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const { rows, error } = useRows<Account>(() => supabase.rpc("mod_search_accounts", { q: search }), `${refreshKey}:${search}`);

  async function call(fn: () => PromiseLike<{ error: unknown }>) {
    setMessage(null);
    const { error: e } = await fn();
    if (e) setMessage(errorText(e));
    else onChange();
  }

  return (
    <div className="space-y-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <input className={`${input} flex-1`} placeholder="Name, email or account id (empty: newest 50)" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className={btnGo} type="submit">
          Search
        </button>
      </form>
      {message && <p className="text-sm text-red-400">{message}</p>}
      {error && <p className="text-red-400">{error}</p>}
      {!rows ? (
        <p>Loading…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-white/60">
              <tr>
                <th className="p-2">Name</th>
                <th className="p-2">Email</th>
                <th className="p-2">City · squad</th>
                <th className="p-2">Joined</th>
                <th className="p-2">Reports against</th>
                <th className="p-2">Posts</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-t border-white/10 align-top">
                  <td className="p-2">
                    {a.display_name ?? "(no name)"} {a.certified && <span title="Certified">✔︎</span>}
                    {a.suspended && <div className="text-xs text-red-400">Suspended: {a.suspension_reason ?? "no reason given"}</div>}
                    <div className="text-xs text-white/40">{a.id}</div>
                  </td>
                  <td className="p-2">{a.email}</td>
                  <td className="p-2">
                    {a.city ?? "–"} · {a.squad ?? "no squad"}
                  </td>
                  <td className="p-2">{new Date(a.created_at).toLocaleDateString()}</td>
                  <td className="p-2">{a.reports_against}</td>
                  <td className="p-2">{a.posts}</td>
                  <td className="space-x-1 space-y-1 p-2">
                    <button className={btn} onClick={() => call(() => supabase.rpc("mod_set_certified", { target: a.id, certified: !a.certified }))}>
                      {a.certified ? "Remove badge" : "Certify"}
                    </button>
                    {a.suspended ? (
                      <button className={btn} onClick={() => call(() => supabase.rpc("mod_set_suspended", { target: a.id, suspended: false }))}>
                        Lift suspension
                      </button>
                    ) : (
                      <button
                        className={btnDanger}
                        onClick={() => {
                          const reason = window.prompt(`Suspend ${a.display_name ?? "this account"}? Reason:`);
                          if (reason !== null) call(() => supabase.rpc("mod_set_suspended", { target: a.id, suspended: true, reason }));
                        }}
                      >
                        Suspend
                      </button>
                    )}
                    <button
                      className={btn}
                      onClick={() => {
                        const name = window.prompt("New display name:", a.display_name ?? "");
                        if (name) call(() => supabase.rpc("mod_rename", { kind: "account", target: a.id, new_name: name, note: "Renamed by a moderator" }));
                      }}
                    >
                      Rename
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function WordFilter({ supabase, refreshKey, onChange }: PanelProps) {
  const { rows, error } = useRows<Term>(() => supabase.rpc("mod_blocked_terms"), refreshKey);
  const [term, setTerm] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function call(fn: () => PromiseLike<{ error: unknown }>) {
    setMessage(null);
    const { error: e } = await fn();
    if (e) setMessage(errorText(e));
    else onChange();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-white/70">
        Posts, comments, chat, direct messages, squad names and descriptions and display names containing any of these whole
        words or phrases are refused. Capitals and common swaps (0 for o, @ for a, $ for s ...) don&apos;t get around it.
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!term.trim()) return;
          call(() => supabase.rpc("mod_add_blocked_term", { term }));
          setTerm("");
        }}
      >
        <input className={`${input} flex-1`} placeholder="Word or phrase to block" value={term} onChange={(e) => setTerm(e.target.value)} />
        <button className={btnGo} type="submit">
          Add
        </button>
      </form>
      {message && <p className="text-sm text-red-400">{message}</p>}
      {error && <p className="text-red-400">{error}</p>}
      <ul className="flex flex-wrap gap-2">
        {(rows ?? []).map((t) => (
          <li key={t.term} className="flex items-center gap-2 rounded border border-white/15 px-2 py-1 text-sm">
            {t.term}
            <button
              className="text-white/50 hover:text-red-400"
              aria-label={`Remove ${t.term}`}
              onClick={() => window.confirm(`Allow "${t.term}" again?`) && call(() => supabase.rpc("mod_remove_blocked_term", { term: t.term }))}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Log({ supabase, refreshKey }: { supabase: Db; refreshKey: number }) {
  const { rows, error } = useRows<LogRow>(() => supabase.rpc("mod_log", { max_rows: 200 }), refreshKey);
  if (error) return <p className="text-red-400">{error}</p>;
  if (!rows) return <p>Loading…</p>;
  if (rows.length === 0) return <p className="text-white/70">No decisions yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-white/60">
          <tr>
            <th className="p-2">When</th>
            <th className="p-2">Who</th>
            <th className="p-2">Action</th>
            <th className="p-2">On</th>
            <th className="p-2">Note</th>
            <th className="p-2">Before</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l, i) => (
            <tr key={i} className="border-t border-white/10 align-top">
              <td className="p-2 whitespace-nowrap">{when(l.created_at)}</td>
              <td className="p-2">{l.moderator}</td>
              <td className="p-2">{l.action}</td>
              <td className="p-2">
                {l.target_kind}
                <div className="text-xs text-white/40">{l.target_id}</div>
              </td>
              <td className="p-2">{l.note}</td>
              <td className="p-2 text-xs text-white/60">{l.snapshot ? JSON.stringify(l.snapshot) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
