import { strengthLevelSchema, strengthPrefsRowSchema, type StrengthPrefsPayload } from "@squad-six/shared";
import { BODYWEIGHT_EQUIPMENT, type Access, type BodyweightEquipment, type Method } from "./library";
import { isAccess, parseProgress, parseSetup, type PlanProgress, type Setup } from "./setup";
import type { Level } from "./templates";
import type { WeightUnit } from "./units";

// The strength preferences: kept on the phone first (fast, works offline) and copied to the account
// (public.strength_prefs) so a new phone or a reinstall keeps them. Whichever copy changed last wins.
// Pure, so it is unit-tested; store.ts does the reading and writing.

export type Prefs = {
  access: Access;
  level: Level | null;
  unit: WeightUnit | null;
  /** The setup questions' answers; null until they have been answered once. */
  setup: Setup | null;
  /** The plan session last started (see nextSessionIndex). */
  progress: PlanProgress | null;
  /** Gym or Bodyweight (calisthenics). Changing it keeps every past workout and lift. */
  method: Method;
  /** A bodyweight athlete's equipment (empty: none). Ignored for Gym. */
  equipment: BodyweightEquipment[];
};

export const DEFAULT_PREFS: Prefs = { access: "gym", level: null, unit: null, setup: null, progress: null, method: "gym", equipment: [] };

/** The method, also for copies saved before methods existed (equipment "No equipment" meant bodyweight). */
const methodOf = (method: unknown, access: Access): Method =>
  method === "gym" || method === "bodyweight" ? method : access === "bodyweight" ? "bodyweight" : "gym";

const equipmentOf = (raw: unknown): BodyweightEquipment[] =>
  Array.isArray(raw) ? BODYWEIGHT_EQUIPMENT.filter((q) => raw.includes(q)) : [];

/**
 * The phone's copy. Read field by field, so a copy from an older version keeps what it can. `at` is when
 * the preferences last changed on this phone (0 for copies saved before syncing existed).
 */
export function readLocalPrefs(raw: unknown): { prefs: Prefs; at: number } {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const access = isAccess(r.access) ? r.access : DEFAULT_PREFS.access;
  return {
    prefs: {
      access,
      method: methodOf(r.method, access),
      equipment: equipmentOf(r.equipment),
      // "new" and "experienced" (before three levels) read as beginner and intermediate.
      level: strengthLevelSchema.safeParse(r.level).data ?? null,
      unit: r.unit === "kg" || r.unit === "lb" ? r.unit : null,
      setup: parseSetup(r.setup),
      progress: parseProgress(r.progress),
    },
    at: typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt) ? r.updatedAt : 0,
  };
}

/** What the phone saves: the preferences and when they changed. */
export const localCopy = (prefs: Prefs, at: number) => ({ ...prefs, updatedAt: at });

/** The account's copy, or null when there is none or it isn't valid (then it counts as nothing saved). */
export function readServerPrefs(row: unknown): { prefs: Prefs; at: number } | null {
  const r = strengthPrefsRowSchema.safeParse(row);
  if (!r.success) return null;
  const at = Date.parse(r.data.updated_at);
  if (!Number.isFinite(at)) return null;
  // A focus this version doesn't know becomes no setup (asked again), like the phone's copy.
  const p = r.data.prefs;
  return { prefs: { ...p, level: p.level ?? null, setup: parseSetup(p.setup), method: methodOf(p.method, p.access), equipment: equipmentOf(p.equipment) }, at };
}

/** The preferences as sent to the account. */
export function toPayload(p: Prefs): StrengthPrefsPayload {
  return { access: p.access, level: p.level, unit: p.unit, setup: p.setup, progress: p.progress, method: p.method, equipment: p.equipment };
}

const isDefault = (p: Prefs) => JSON.stringify(toPayload(p)) === JSON.stringify(toPayload(DEFAULT_PREFS));

/**
 * After reading the account's copy: take it (pull), send the phone's (push), or nothing. The newer copy
 * wins; with no account copy, the phone's is sent if it holds anything.
 */
export function syncDecision(local: { prefs: Prefs; at: number }, server: { at: number } | null): "pull" | "push" | "none" {
  if (!server) return local.at > 0 || !isDefault(local.prefs) ? "push" : "none";
  if (server.at > local.at) return "pull";
  if (local.at > server.at) return "push";
  return "none";
}
