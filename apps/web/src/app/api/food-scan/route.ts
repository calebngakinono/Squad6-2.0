import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import { allowanceError, LABEL_OUTPUT_JSON_SCHEMA, LABEL_PROMPT, MODEL_OUTPUT_JSON_SCHEMA, scanRequestSchema, scanSettings, SYSTEM_PROMPT, toLabelResult, toScanResult } from "@/lib/food-scan";

// POST /api/food-scan: a food estimate, or a nutrition label read, for the app (src/lib/food-scan.ts). The caller signs in with their
// Supabase session (Authorization: Bearer <access token>). Each request is counted against their daily
// allowance in the database before the paid model is called. Photos are not stored here: they go to the
// model and are dropped. Answers: 200 { result, left }, 400 bad request, 401 not signed in, 429 over the
// allowance, 503 scanning is off (no API key configured), 502 the model failed.

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json(401, { error: "not_signed_in" });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "bad_request" });
  }
  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) return json(400, { error: "bad_request" });

  const { apiKey, model } = scanSettings();
  if (!apiKey) return json(503, { error: "scanning_off" });

  // Signed in as the caller, so the database knows who is asking and counts it against them.
  const env = getPublicEnv();
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const allowance = await supabase.rpc("begin_food_scan", { kind: parsed.data.kind });
  if (allowance.error) {
    const e = allowanceError(allowance.error.message);
    return json(e.status, { error: e.error });
  }

  const input = parsed.data;
  const label = input.kind === "label";
  const content: Anthropic.ContentBlockParam[] =
    input.kind === "label"
      ? [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: input.image_base64 } },
          { type: "text", text: "Read this nutrition label." },
        ]
      : input.kind === "photo"
      ? [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: input.image_base64 } },
          { type: "text", text: input.note ? `Log this meal. The person adds: ${input.note}` : "Log this meal." },
        ]
      : [{ type: "text", text: `Log this meal, described by the person: ${input.text}` }];

  try {
    const client = new Anthropic({ apiKey, timeout: 30_000, maxRetries: 1 });
    const response = await client.messages.create({
      model,
      max_tokens: 2000,
      system: label ? LABEL_PROMPT : SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
      output_config: { effort: "low", format: { type: "json_schema", schema: label ? LABEL_OUTPUT_JSON_SCHEMA : MODEL_OUTPUT_JSON_SCHEMA } },
    });
    if (response.stop_reason === "refusal") return json(200, { result: { status: "unclear", message: "Couldn't read this one. Log it another way." }, left: allowance.data });
    const text = response.content.find((b) => b.type === "text");
    let raw: unknown = null;
    try {
      raw = text?.type === "text" ? JSON.parse(text.text) : null;
    } catch {
      raw = null;
    }
    return json(200, { result: label ? toLabelResult(raw) : toScanResult(raw), left: allowance.data, model });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(502, { error: "busy" });
    return json(502, { error: "unavailable" });
  }
}
