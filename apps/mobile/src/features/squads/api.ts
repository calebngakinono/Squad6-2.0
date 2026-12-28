import { joinRequestDetailSchema, joinRequestInputSchema } from "@squad-six/shared";

import { supabase } from "@/lib/supabase";
import type { Invitation, Standing } from "./joining";

// Reads use RLS-filtered tables; every change goes through a database function (the server enforces rules).

/** A teammate: name and city only (never a precise location). */
export type Member = {
  userId: string;
  name: string | null;
  city: string | null;
  role: "captain" | "member";
  joinedAt: string;
  /** The version of the squad's commitments they agreed to last (0: none yet). */
  agreed: number;
};
/** Where the squad competes this season, and a planned change from a later season. */
export type HomeCity = {
  city: string | null;
  cityId: number | null;
  /** A planned change: the city, and the first day and name of the season it starts. */
  next: { city: string; cityId: number; fromDate: string; seasonName: string } | null;
};
/** A pending request as the captain sees it. Season figures are the server's records. */
export type JoinRequest = {
  id: string;
  userId: string;
  name: string | null;
  createdAt: string;
  note: string | null;
  city: string | null;
  country: string | null;
  memberSince: string;
  season: number;
  /** "Winter 2027" (null from servers older than four seasons). */
  seasonName: string | null;
  seasonWorkouts: number;
  seasonPoints: number;
};
export type MySquad = {
  id: string;
  name: string;
  city: string;
  description: string | null;
  myRole: "captain" | "member";
  /** This season's home city and any planned change; null if it couldn't be read. */
  homeCity: HomeCity | null;
  members: Member[];
  inviteCode: string | null;
  requests: JoinRequest[]; // Only filled for the captain.
};
export type MyPendingRequest = { id: string; squadId: string; squadName: string; city: string; createdAt: string };

export type SquadHome =
  | { kind: "in-squad"; squad: MySquad }
  | { kind: "no-squad"; pending: MyPendingRequest[] };

/** The names and cities of these athletes, by id. */
export async function people(userIds: string[]): Promise<Map<string, { name: string | null; city: string | null }>> {
  if (userIds.length === 0) return new Map();
  const { data, error } = await supabase.from("profiles").select("id, display_name, city").in("id", userIds);
  if (error) throw error;
  return new Map(data.map((p) => [p.id, { name: p.display_name, city: p.city }]));
}

/** The city on my own profile (set in onboarding): the starting choice for a new squad's city. */
export async function loadMyCityId(userId: string): Promise<number | null> {
  const { data, error } = await supabase.from("profiles").select("city_id").eq("id", userId).single();
  if (error) throw error;
  return data.city_id;
}

/** What one of my workouts added to the squad's total, from my own ledger entries for it. */
export async function loadSquadPoints(workoutId: string, squadId: string): Promise<number> {
  const { data, error } = await supabase.from("points_ledger").select("points").eq("source_type", "workout").eq("source_id", workoutId).eq("squad_id", squadId);
  if (error) throw error;
  return data.reduce((sum, entry) => sum + entry.points, 0);
}

/** My squad's home city this season and any planned change (members only). */
export async function loadHomeCity(): Promise<HomeCity> {
  const { data, error } = await supabase.rpc("my_squad_home_city");
  if (error) throw error;
  const row = data?.[0];
  return {
    city: row?.city ?? null,
    cityId: row?.city_id ?? null,
    next:
      row?.next_city && row.next_city_id != null && row.next_from_date != null
        ? { city: row.next_city, cityId: row.next_city_id, fromDate: row.next_from_date, seasonName: row.next_season_name ?? "next season" }
        : null,
  };
}

export async function loadSquadHome(userId: string): Promise<SquadHome> {
  const { data: membership, error } = await supabase
    .from("squad_members")
    .select("squad_id, role")
    .eq("user_id", userId)
    .is("left_at", null)
    .maybeSingle();
  if (error) throw error;

  if (!membership) {
    const { data: reqs, error: reqErr } = await supabase
      .from("squad_join_requests")
      .select("id, squad_id, created_at, squads(name, city)")
      .eq("user_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    if (reqErr) throw reqErr;
    return {
      kind: "no-squad",
      pending: reqs.map((r) => ({
        id: r.id,
        squadId: r.squad_id,
        createdAt: r.created_at,
        squadName: r.squads?.name ?? "Squad",
        city: r.squads?.city ?? "",
      })),
    };
  }

  const squadId = membership.squad_id;
  const isCaptain = membership.role === "captain";
  const [squadRes, membersRes, codeRes, reqRes] = await Promise.all([
    supabase.from("squads").select("id, name, city, description").eq("id", squadId).single(),
    supabase
      .from("squad_members")
      .select("user_id, role, joined_at, commitments_version")
      .eq("squad_id", squadId)
      .is("left_at", null)
      .order("joined_at"),
    supabase.from("squad_invite_codes").select("code").eq("squad_id", squadId).maybeSingle(),
    isCaptain
      ? supabase.rpc("squad_join_request_details", { target_squad: squadId })
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [squadRes, membersRes, codeRes, reqRes]) if (r.error) throw r.error;

  const memberRows = membersRes.data ?? [];
  const requestRows = joinRequestDetailSchema.array().parse(reqRes.data ?? []);
  const [peopleMap, home] = await Promise.all([people(memberRows.map((m) => m.user_id)), loadHomeCity().catch(() => null)]);

  return {
    kind: "in-squad",
    squad: {
      id: squadRes.data!.id,
      name: squadRes.data!.name,
      // The home city for this season (it can differ from the founding city from a later season on).
      city: home?.city ?? squadRes.data!.city,
      homeCity: home,
      description: squadRes.data!.description,
      myRole: isCaptain ? "captain" : "member",
      inviteCode: codeRes.data?.code ?? null,
      members: memberRows.map((m) => ({
        userId: m.user_id,
        name: peopleMap.get(m.user_id)?.name ?? null,
        city: peopleMap.get(m.user_id)?.city ?? null,
        role: m.role === "captain" ? "captain" : "member",
        joinedAt: m.joined_at,
        agreed: m.commitments_version,
      })),
      requests: requestRows.map((r) => ({
        id: r.request_id,
        userId: r.user_id,
        name: r.display_name,
        createdAt: r.requested_at,
        note: r.note,
        city: r.city,
        country: r.country,
        memberSince: r.member_since,
        season: r.season,
        seasonName: r.season_name ?? null,
        seasonWorkouts: r.season_workouts,
        seasonPoints: r.season_points,
      })),
    },
  };
}

/** The squad behind an invite code, and where this person stands with it. Null: no squad has that code. */
export async function loadInvitation(userId: string, code: string): Promise<Invitation | null> {
  const squad = await squadApi.preview(code);
  if (!squad) return null;
  const [about, standing] = await Promise.all([
    supabase.from("squads").select("description").eq("id", squad.squad_id).single(),
    loadStanding(userId, squad.squad_id),
  ]);
  if (about.error) throw about.error;
  return { squad: { id: squad.squad_id, name: squad.name, city: squad.city, members: squad.member_count }, about: about.data.description, ...standing };
}

/** The squad this person is in, and whether they have asked to join this one. */
export async function loadStanding(userId: string, squadId: string): Promise<Standing> {
  const [mine, request] = await Promise.all([
    supabase.from("squad_members").select("squads(id, name)").eq("user_id", userId).is("left_at", null).maybeSingle(),
    supabase.from("squad_join_requests").select("id").eq("squad_id", squadId).eq("user_id", userId).eq("status", "pending").maybeSingle(),
  ]);
  if (mine.error ?? request.error) throw mine.error ?? request.error;
  return { mine: mine.data?.squads ?? null, request: request.data?.id ?? null };
}

async function call<T>(promise: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

export const squadApi = {
  /** Captain: the squad's home city from next season (choosing the current one cancels a plan). */
  setHomeCity: (cityId: number) => call(supabase.rpc("set_squad_home_city", { new_city: cityId })),
  /** Whether no other active squad has this name (capitals and extra spaces don't count). */
  nameAvailable: (name: string) => call(supabase.rpc("squad_name_available", { squad_name: name })),
  create: (name: string, cityId: number, description: string) =>
    call(supabase.rpc("create_squad", { squad_name: name, squad_city_id: cityId, squad_description: description })),
  preview: async (code: string) => (await call(supabase.rpc("preview_squad", { invite_code: code })))?.[0] ?? null,
  /** Ask to join with an optional note for the captain (validated before it is sent). */
  requestToJoin: (code: string, note?: string) =>
    call(supabase.rpc("request_to_join", joinRequestInputSchema.parse({ invite_code: code, note }))),
  cancelRequest: (id: string) => call(supabase.rpc("cancel_join_request", { request_id: id })),
  decide: (id: string, approve: boolean) => call(supabase.rpc("decide_join_request", { request_id: id, approve })),
  leave: () => call(supabase.rpc("leave_squad")),
  remove: (userId: string) => call(supabase.rpc("remove_squad_member", { member_user: userId })),
  makeCaptain: (userId: string) => call(supabase.rpc("transfer_captaincy", { new_captain: userId })),
  newInviteCode: () => call(supabase.rpc("regenerate_invite_code")),
  setDisplayName: async (userId: string, name: string) => {
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", userId);
    if (error) throw error;
  },
  getDisplayName: async (userId: string) => {
    const { data, error } = await supabase.from("profiles").select("display_name").eq("id", userId).single();
    if (error) throw error;
    return data.display_name;
  },
};
