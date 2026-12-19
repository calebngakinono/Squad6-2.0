import {
  commitmentsInputSchema,
  squadCommitmentsSchema,
  squadRuleSchema,
  type CommitmentsInput,
  type SquadCommitments,
  type SquadRule,
} from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

// Squad commitments: anyone signed in reads them; only the captain changes them; members agree to changes.
// Social only: nothing here touches points.

export type Commitments = { commitments: SquadCommitments | null; rules: SquadRule[] };

export async function loadCommitments(squadId: string): Promise<Commitments> {
  const [c, r] = await Promise.all([
    supabase
      .from("squad_commitments")
      .select("squad_id, weekly_workouts, preferred_days, group_days, rest_days, schedule, reminders, version, updated_at")
      .eq("squad_id", squadId)
      .maybeSingle(),
    supabase.from("squad_rules").select("id, kind, body, position").eq("squad_id", squadId).order("position"),
  ]);
  if (c.error) throw c.error;
  if (r.error) throw r.error;
  const parsed = c.data ? squadCommitmentsSchema.safeParse(c.data) : null;
  const rules = (r.data ?? []).flatMap((row) => {
    const p = squadRuleSchema.safeParse(row);
    return p.success ? [p.data] : [];
  });
  return { commitments: parsed?.success ? parsed.data : null, rules };
}

/** The version of my squad's commitments I last agreed to (0: none yet). */
export async function loadMyAgreedVersion(userId: string): Promise<number> {
  const { data, error } = await supabase.from("squad_members").select("commitments_version").eq("user_id", userId).is("left_at", null).maybeSingle();
  if (error) throw error;
  return data?.commitments_version ?? 0;
}

/** Captain only. Returns the version now in force. */
export async function saveCommitments(input: CommitmentsInput): Promise<number> {
  const v = commitmentsInputSchema.parse(input);
  const { data, error } = await supabase.rpc("set_squad_commitments", {
    weekly_workouts: v.weekly_workouts as number,
    preferred_days: v.preferred_days,
    group_days: v.group_days,
    rest_days: v.rest_days,
    schedule: v.schedule,
    reminders: v.reminders,
    rules: v.rules.filter(Boolean),
    consequence: v.consequence,
  });
  if (error) throw error;
  return data;
}

export async function agreeToCommitments(version: number): Promise<void> {
  const { error } = await supabase.rpc("acknowledge_squad_commitments", { seen_version: version });
  if (error) throw error;
}

export async function reportRule(ruleId: string, reason?: string): Promise<void> {
  const { error } = await supabase.rpc("report_squad_rule", { rule: ruleId, reason: reason ?? (null as unknown as string) });
  if (error) throw error;
}

/** Plain words for the errors the server can give. */
export function commitmentsErrorMessage(e: unknown): string {
  const m = (e as { message?: string } | null)?.message ?? "";
  if (m.includes("not_captain")) return "Only the captain can change the squad's commitments.";
  if (m.includes("too_many_rules")) return "A squad can have up to five rules.";
  if (m.includes("content_not_allowed")) return "One of the rules uses a word that isn't allowed on Squad Six.";
  if (m.includes("commitments_changed")) return "The captain changed the commitments again. Read the new version first.";
  if (m.includes("rest_and_group_day")) return "A day can't be both a group workout day and a rest day.";
  if (m.includes("rule_too_short")) return "Each rule needs at least three characters.";
  return "Check your connection and try again.";
}
