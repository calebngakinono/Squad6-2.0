import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";

// Runs the real squad API against a LOCAL Supabase (never staging/production). Skipped unless
// SQUADS_IT_URL and SQUADS_IT_KEY are set, e.g.:
//   SQUADS_IT_URL=http://127.0.0.1:25321 SQUADS_IT_KEY=<local publishable key> pnpm test
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

// api.ts imports the app's client; swap in whichever test user is "signed in".
const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

const newUser = async (label: string) => {
  const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
  const email = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const { data, error } = await client.auth.signUp({ email, password: "test-password-123" });
  if (error) throw error;
  return { client, id: data.user!.id };
};

/** Squad names are unique, and a local database keeps the ones from earlier runs. */
const freshName = (word: string) => `${word} ${Date.now() % 1_000_000}`;

describe.skipIf(!isLocal)("squad API against local Supabase", () => {
  let api: typeof import("./api");
  beforeAll(async () => {
    api = await import("./api");
  });

  it("create → share code → request → approve → both see the squad", async () => {
    const captain = await newUser("captain");
    const athlete = await newUser("athlete");
    const name = freshName("Integration Squad");

    current.client = captain.client;
    await api.squadApi.setDisplayName(captain.id, "Cap");
    await api.squadApi.create(name, 5419384, "Up before the sun.");
    const capHome = await api.loadSquadHome(captain.id);
    expect(capHome.kind).toBe("in-squad");
    const code = capHome.kind === "in-squad" ? capHome.squad.inviteCode! : "";
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);

    current.client = athlete.client;
    await api.squadApi.setDisplayName(athlete.id, "Ath");
    const invitation = await api.loadInvitation(athlete.id, code);
    expect(invitation).toMatchObject({ squad: { name, city: "Denver, Colorado", members: 1 }, about: "Up before the sun.", mine: null, request: null });
    const asked = await api.squadApi.requestToJoin(code, "  I run three times a week.  ");
    expect(await api.loadInvitation(athlete.id, code)).toEqual({ ...invitation, request: asked });
    const waiting = await api.loadSquadHome(athlete.id);
    expect(waiting).toMatchObject({ kind: "no-squad", pending: [{ squadId: invitation!.squad.id, squadName: name, city: "Denver, Colorado" }] });

    current.client = captain.client;
    const withRequest = await api.loadSquadHome(captain.id);
    const request = withRequest.kind === "in-squad" ? withRequest.squad.requests[0] : undefined;
    expect(request).toMatchObject({ name: "Ath", note: "I run three times a week.", seasonWorkouts: 0, seasonPoints: 0 });
    await api.squadApi.decide(request!.id, true);

    current.client = athlete.client;
    const joined = await api.loadSquadHome(athlete.id);
    expect(joined.kind).toBe("in-squad");
    if (joined.kind === "in-squad") {
      expect(joined.squad.myRole).toBe("member");
      expect(joined.squad.members.map((m) => m.name)).toEqual(["Cap", "Ath"]);
      expect(joined.squad.requests).toEqual([]); // members don't see requests
    }
    expect(await api.loadInvitation(athlete.id, code)).toMatchObject({ squad: { members: 2 }, mine: { id: invitation!.squad.id, name }, request: null });
  });

  it("returns stable error codes the app maps to text", async () => {
    const u = await newUser("solo");
    current.client = u.client;
    expect(await api.loadInvitation(u.id, "ZZZZZZZZ")).toBeNull();
    await expect(api.squadApi.requestToJoin("ZZZZZZZZ")).rejects.toMatchObject({ message: "invalid_invite_code" });
    await api.squadApi.create(freshName("Solo"), 5574991, "");
    await expect(api.squadApi.create("Again", 5574991, "")).rejects.toMatchObject({ message: "already_in_squad" });

    // The city picker's search and lookup, against the real list.
    const cities = await import("@/features/cities/api");
    const found = await cities.searchCities("st. george");
    expect(found[0]).toMatchObject({ name: "Saint George", region: "Utah", country_code: "US" });
    expect(await cities.searchCities("s")).toEqual([]);
    expect(await cities.loadCity(found[0].id)).toMatchObject({ name: "Saint George", country: "United States" });
  });
});
