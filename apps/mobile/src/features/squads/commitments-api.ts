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

/** What my squad agreed on, for its captain to change. */
export async function loadMySquadsCommitments(userId: string): Promise<Commitments> {
  const { data, error } = await supabase.from("squad_members").select("squad_id, role").eq("user_id", userId).is("left_at", null).maybeSingle();
  if (error) throw error;
  if (data?.role !== "captain") throw new Error("not_captain");
  return loadCommitments(data.squad_id);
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
