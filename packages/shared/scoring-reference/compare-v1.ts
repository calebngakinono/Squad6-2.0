// Runs the same random days through the real scoring engine and through v1.ts, and compares every field of every
// workout and every athlete's ledger total. Points are whole numbers: there is no tolerance.
//
//   node packages/shared/scoring-reference/compare-v1.ts <local database url> [days] [seed]
//
// Days are compared in batches, each in a transaction that is rolled back. Local databases only.
import { spawnSync } from "node:child_process";
import { random } from "./random.ts";
import { scoreDay, setLogCounts, type Activity, type Category, type Workout } from "./v1.ts";

const [url, daysArg, seedArg] = process.argv.slice(2);
if (!url || !/@(127\.0\.0\.1|localhost)[:/]|host=\//.test(url)) {
  console.error("usage: compare-v1.ts <local database url> [days] [seed]");
  process.exit(2);
}
const DAYS = Number(daysArg ?? 500);
const SEED = Number(seedArg ?? Date.now() % 2 ** 31);
/** Postgres has no statistics about rows that aren't committed, so scoring many days in one transaction gets slow. */
const BATCH = 500;
/** Changes the model on purpose, to prove that a difference is noticed. */
const planted = process.env.PLANT_MISTAKE === "1";

const ACTIVITIES: Activity[] = ["run", "walk", "hike", "cycle", "swim", "strength", "strength", "strength", "hiit", "yoga", "indoor_cardio", "other"];
const SPEED: Partial<Record<Activity, [number, number]>> = { run: [5, 27], walk: [2, 13], hike: [2, 13], cycle: [10, 63], swim: [1, 4] };
const DATE = "2026-06-01";
const time = (minutes: number, seconds = 0) => `timestamptz '${DATE} 00:00+00' + interval '${minutes * 60 + seconds} s'`;
const fixed = (x: number, digits: number) => Number(x.toFixed(digits));

const insert = (table: string, columns: string, values: string[]) => {
  let sql = "";
  for (let i = 0; i < values.length; i += 1000) sql += `insert into ${table} (${columns}) values\n${values.slice(i, i + 1000).join(",\n")};\n`;
  return sql;
};
const differences: string[] = [];
const seen: Record<string, number> = {};
let workouts = 0;

function compareBatch(seed: number, days: number) {
  const r = random(seed);
  const uuid = () => {
    const hex = Array.from({ length: 32 }, () => r.int(0, 15).toString(16)).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20)}`;
  };
  const rows = { users: [] as string[], sessions: [] as string[], evidence: [] as string[], metrics: [] as string[], sets: [] as string[] };
  const athletes: { id: string; day: (Workout & { id: string })[] }[] = [];

  for (let a = 0; a < days; a++) {
    const user = uuid();
    rows.users.push(`('${user}', 'compare${a}@example.com')`);
    const day: (Workout & { id: string })[] = [];
    let start = r.int(0, 500);
    for (let n = r.pick([1, 1, 2, 2, 3, 4]); n > 0; n--) {
      const activity = r.pick(ACTIVITIES);
      const minutes = r.pick([r.int(5, 24), r.int(20, 75), r.int(20, 150)]);
      const end = start + minutes;
      if (end > 1400) break;
      const id = uuid();
      const imported = activity !== "strength" || r.chance(0.4);
      const activeSeconds = imported ? minutes * 60 : Math.max(60, Math.floor(minutes * 60 * r.between(0.7, 1)));
      let categories: Category[] = [];
      let km: number | null = null;
      let sets = 0;

      if (!imported && r.chance(0.9)) {
        const count = r.int(3, 30);
        const spread = r.between(0.4, 1) * minutes * 60;
        const clumsy = r.chance(0.3);
        const taps = Array.from({ length: count }, (_, i) => fixed(clumsy ? r.between(0, spread) : (i * spread) / count + r.between(0, 20), 1));
        rows.sets.push(...taps.map((t) => `('${id}', gen_random_uuid(), 'Squat', 8, ${time(start, t)})`));
        if (setLogCounts(taps, activeSeconds)) {
          categories.push("live_set_log");
          sets = count;
        }
      }
      if (imported || r.chance(0.5)) {
        const overlap = imported ? 1 : fixed(r.between(0.5, 1), 3);
        const heart = r.chance(0.8) ? { coverage: fixed(r.between(0.4, 1), 3), low: r.int(55, 110), range: r.int(0, 80) } : null;
        const speed = SPEED[activity];
        const meters = speed && r.chance(0.9) ? fixed((minutes / 60) * r.between(...speed) * 1000, 1) : null;
        const hr = heart ? `500, ${Math.floor(heart.coverage * minutes)}, ${heart.low}, ${heart.low + heart.range / 2}, ${heart.low + heart.range}` : "null, null, null, null, null";
        rows.evidence.push(`('${id}', 'healthkit', '${id}', 'com.example.app', ${time(start)}, ${time(end)}, ${overlap}, ${meters ?? "null"}, ${hr})`);
        rows.metrics.push(`('${id}', 'platform_overlap', ${overlap}, 'healthkit', 'synced')`);
        if (heart) rows.metrics.push(`('${id}', 'hr_coverage', ${heart.coverage}, 'healthkit', 'synced')`);
        if (heart && heart.coverage >= 0.7 && heart.range >= 5) categories.push("heart_rate");
        if (overlap >= 0.8) {
          categories.push("platform_record");
          if (meters !== null) km = meters / 1000;
        }
      }
      // An imported record earns points only with heart rate behind it.
      if (imported && !categories.includes("heart_rate")) categories = [];

      day.push({ id, activity, start, end, activeSeconds, categories, km, sets });
      rows.sessions.push(`('${id}', '${user}', gen_random_uuid(), '${activity}', 'submitted', ${time(start)}, ${time(end)}, ${activeSeconds}, 'UTC', '${DATE}', '${imported ? "imported" : "live"}')`);
      start = end + r.pick([0, 1, 5, 30, 100, 119, 120, 121, 200, 400]);
    }
    athletes.push({ id: user, day });
  }

  // Everything is saved while scoring is off, then v1 is switched on and each day is scored once.
  const sql = `\\set ON_ERROR_STOP 1
begin;
alter table public.scoring_rule_versions disable trigger user;
update public.scoring_rule_versions set active_from = null;
update public.competition_periods set finalized_at = null;
${insert("auth.users", "id, email", rows.users)}
${insert("public.workout_sessions", "id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, origin", rows.sessions)}
${insert("public.workout_evidence", "session_id, provider, external_record_id, source_bundle_id, started_at, ended_at, overlap, distance_m, hr_samples, hr_minutes, hr_min, hr_avg, hr_max", rows.evidence)}
${insert("public.workout_metrics", "session_id, metric, value, source, provenance", rows.metrics)}
${insert("public.strength_sets", "session_id, client_set_id, exercise, reps, effective_at", rows.sets)}
update public.scoring_rule_versions set active_from = '2026-01-01' where version = 'v1';
create temp table compared as select id from auth.users where email like 'compare%@example.com';
select count(public.score_day(id, '${DATE}')) from compared;
\\echo SCORES
select session_id, status, base, verification, performance, factor, total from public.workout_scores
  where session_id in (select s.id from public.workout_sessions s join compared c on c.id = s.user_id);
\\echo LEDGER
select user_id, sum(points), count(*) filter (where kind <> 'award') from public.points_ledger where user_id in (select id from compared) group by 1;
rollback;
  `;
  const run = spawnSync("psql", [url, "-qXAt", "-F,"], { input: sql, encoding: "utf8", maxBuffer: 2 ** 30 });
  if (run.status !== 0 || !run.stdout?.includes("LEDGER")) {
    console.error(run.error?.message ?? run.stderr.slice(0, 2000));
    process.exit(2);
  }
  const [scoreText = "", ledgerText = ""] = run.stdout.split("SCORES\n")[1]!.split("LEDGER\n");
  const table = (text: string) => new Map(text.trim().split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf(",")), l.slice(l.indexOf(",") + 1)]));
  const scores = table(scoreText);
  const ledger = table(ledgerText);

  for (const { id, day } of athletes) {
    const expected = scoreDay(day);
    day.forEach((w, i) => {
      const e = expected[i]!;
      const total = planted && e.total === 225 ? 226 : e.total;
      seen[e.status] = (seen[e.status] ?? 0) + 1;
      const want = `${e.status},${e.base},${e.verification},${e.performance},${e.factor.toFixed(2)},${total}`;
      // A factor of 0 is stored as "0" when nothing was scored and as "0.00" otherwise.
      const got = (scores.get(w.id) ?? "no score").replace(/,0(\.0+)?,(\d+)$/, ",0.00,$2");
      if (got !== want) differences.push(`${JSON.stringify(w)}\n  database ${got}\n  model    ${want}`);
    });
    const want = expected.reduce((sum, s) => sum + s.total, 0);
    const got = ledger.get(id) ?? "0,0";
    if (got !== `${want},0`) differences.push(`ledger of ${id}: database ${got}, model ${want},0`);
  }
  workouts += athletes.reduce((n, a) => n + a.day.length, 0);
}

for (let done = 0; done < DAYS; done += BATCH) compareBatch(SEED + done, Math.min(BATCH, DAYS - done));
console.log(`v1: ${DAYS} athlete days, ${workouts} workouts (${Object.entries(seen).map(([k, n]) => `${n} ${k}`).join(", ")}), ${differences.length} differences, seed ${SEED}`);
for (const d of differences.slice(0, 5)) console.log(d);
process.exit(differences.length === 0 ? 0 : 1);
