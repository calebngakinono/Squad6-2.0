import type { Database } from "@squad-six/shared";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

// Training places through the app's own calls, against a LOCAL Supabase only (see squads/api.integration.test.ts).
const url = process.env.SQUADS_IT_URL;
const key = process.env.SQUADS_IT_KEY;
const isLocal = !!url && /^http:\/\/(127\.0\.0\.1|localhost)/.test(url);

const current: { client: SupabaseClient<Database> | null } = { client: null };
vi.mock("@/lib/supabase", () => ({
  get supabase() {
    return current.client;
  },
}));

async function athlete(name: string) {
  const client = createClient<Database>(url!, key!, { auth: { persistSession: false } });
  const { data } = await client.auth.signUp({ email: `place-${name}-${Date.now()}@example.com`, password: "test-password-123" });
  await client.rpc("complete_onboarding", {
    flow_version: 2, answers: {}, display_name: name, city_id: 5419384, home_timezone: "America/Denver", weekly_commitment: 3,
  });
  return { client, id: data.user!.id };
}

describe.skipIf(!isLocal)("training places against local Supabase", () => {
  it("saves my environment and places, which only I can see", async () => {
    const api = await import("./api");
    const me = await athlete("Me");
    current.client = me.client;

    expect(await api.loadEnvironment(me.id)).toBeNull();
    await api.saveEnvironment(me.id, "home");
    expect(await api.loadEnvironment(me.id)).toBe("home");

    const garage = await api.addPlace({ name: " Garage gym ", kind: "home", location_check: true });
    expect(garage).toMatchObject({ name: "Garage gym", kind: "home", location_check: true });
    await api.updatePlace(garage.id, { name: "Garage", kind: "home", location_check: false });
    for (const n of [1, 2, 3, 4]) await api.addPlace({ name: `Gym ${n}`, kind: "gym", location_check: false });
    const sixth = await api.addPlace({ name: "Sixth", kind: "gym", location_check: false }).catch((e: unknown) => e);
    expect(api.placeErrorMessage(sixth)).toMatch(/up to five/);
    expect((await api.loadPlaces()).map((p) => p.name)).toEqual(["Garage", "Gym 1", "Gym 2", "Gym 3", "Gym 4"]);

    const other = await athlete("Other");
    current.client = other.client;
    expect(await api.loadPlaces()).toEqual([]);

    current.client = me.client;
    await api.removePlace(garage.id);
    expect(await api.loadPlaces()).toHaveLength(4);
  });
});
