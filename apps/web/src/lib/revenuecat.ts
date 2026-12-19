import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

// The RevenueCat webhook (/api/revenuecat). RevenueCat sends each subscription event with the Authorization header
// set in its dashboard; the event is checked here and applied by apply_revenuecat_event in the database, which
// decides what it means for access. Off (503) until both server-only settings exist.

export type WebhookSettings = { auth: string; secretKey: string } | null;

export function webhookSettings(env: Record<string, string | undefined> = process.env): WebhookSettings {
  const auth = env.REVENUECAT_WEBHOOK_AUTH?.trim();
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();
  // A short shared secret is too easy to guess.
  if (!auth || auth.length < 16 || !secretKey) return null;
  return { auth, secretKey };
}

/** Constant-time comparison of the Authorization header with the configured value. */
export function authorized(header: string | null, expected: string): boolean {
  if (!header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const id = z.string().min(1).max(200);

/** The fields of a RevenueCat event the database reads; anything else is passed through untouched. */
export const webhookBodySchema = z.object({
  api_version: z.string().max(10).optional(),
  event: z
    .looseObject({
      id,
      type: z.string().regex(/^[A-Z_]{2,40}$/),
      app_user_id: id.optional(),
      event_timestamp_ms: z.number().int().nonnegative(),
      expiration_at_ms: z.number().int().nonnegative().nullable().optional(),
      entitlement_ids: z.array(id).max(20).nullable().optional(),
      entitlement_id: id.nullable().optional(),
      product_id: z.string().max(200).nullable().optional(),
      store: z.string().max(40).nullable().optional(),
      environment: z.enum(["PRODUCTION", "SANDBOX"]).optional(),
      transferred_from: z.array(id).max(50).optional(),
      transferred_to: z.array(id).max(50).optional(),
    }),
});
export type WebhookBody = z.infer<typeof webhookBodySchema>;
