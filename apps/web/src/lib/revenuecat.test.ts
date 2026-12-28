import { describe, expect, it } from "vitest";
import { authorized, webhookBodySchema, webhookSettings } from "./revenuecat";

const event = {
  id: "CDD8D0A0-0F8E-4A0A-9E2B-1F4C9B7C2D11",
  type: "INITIAL_PURCHASE",
  app_user_id: "00000000-0000-0000-0000-0000000016a1",
  event_timestamp_ms: 1766150000000,
  expiration_at_ms: 1768828400000,
  entitlement_ids: ["nutrition"],
  product_id: "nutrition_monthly",
  store: "APP_STORE",
  environment: "PRODUCTION",
  price: 4.99,
};

describe("webhookSettings", () => {
  it("is off without both server-only values, or with a short secret", () => {
    expect(webhookSettings({})).toBeNull();
    expect(webhookSettings({ REVENUECAT_WEBHOOK_AUTH: "x".repeat(32) })).toBeNull();
    expect(webhookSettings({ REVENUECAT_WEBHOOK_AUTH: "short", SUPABASE_SECRET_KEY: "sb_secret_x" })).toBeNull();
    expect(webhookSettings({ REVENUECAT_WEBHOOK_AUTH: "x".repeat(32), SUPABASE_SECRET_KEY: "sb_secret_x" })).toEqual({
      auth: "x".repeat(32),
      secretKey: "sb_secret_x",
    });
  });
});

describe("authorized", () => {
  it("accepts only the exact configured value", () => {
    const secret = "Bearer " + "s".repeat(32);
    expect(authorized(secret, secret)).toBe(true);
    expect(authorized(secret + "x", secret)).toBe(false);
    expect(authorized("Bearer " + "t".repeat(32), secret)).toBe(false);
    expect(authorized(null, secret)).toBe(false);
  });
});

describe("webhookBodySchema", () => {
  it("accepts a RevenueCat event and keeps fields it doesn't read", () => {
    const parsed = webhookBodySchema.parse({ api_version: "1.0", event });
    expect(parsed.event).toMatchObject({ type: "INITIAL_PURCHASE", price: 4.99 });
  });
  it("refuses anything that isn't an event", () => {
    expect(webhookBodySchema.safeParse({}).success).toBe(false);
    expect(webhookBodySchema.safeParse({ event: { ...event, id: "" } }).success).toBe(false);
    expect(webhookBodySchema.safeParse({ event: { ...event, type: "drop table" } }).success).toBe(false);
    expect(webhookBodySchema.safeParse({ event: { ...event, environment: "STAGING" } }).success).toBe(false);
    expect(webhookBodySchema.safeParse({ event: { ...event, event_timestamp_ms: "soon" } }).success).toBe(false);
  });
});
