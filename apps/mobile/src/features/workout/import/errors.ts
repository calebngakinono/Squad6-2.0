import { causeMessage } from "@/lib/errors";

// Why a workout from Apple Health couldn't be added, from the server's own code. Pure, so it is unit-tested.

const REFUSED: Record<string, string> = {
  manual_record: "Workouts typed into Apple Health by hand can't be added.",
  too_short: "Only workouts of 5 minutes or more can be added.",
  too_long: "It went on for more than 12 hours, so it can't be added.",
  too_old: "Only workouts from the last 7 days can be added.",
  timezone_required: "Set your home time zone in Settings first.",
  evidence_already_used: "This workout was already added to another account.",
};

export function importErrorMessage(error: unknown): string {
  const code = (error as { message?: string } | null)?.message ?? "";
  return REFUSED[code] ?? `Couldn't add it. ${causeMessage(error)}`;
}
