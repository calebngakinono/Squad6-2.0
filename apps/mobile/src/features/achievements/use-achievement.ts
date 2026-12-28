import { progressToward, type AchievementDefinition, type EarnedAchievement, type MyWorkout, type Toward } from "@squad-six/shared";
import { useCallback, useRef, useState } from "react";
import { loadMyWorkoutOf } from "@/features/history/api";
import { isOffline, loadErrorMessage } from "@/lib/errors";
import { part, readParts } from "@/lib/page-parts";
import { useShown } from "@/lib/use-page";
import { knownAward, loadAchievementProgress, loadAward, loadCabinet, loadDefinitions, loadHolders, loadMyFeatured, loadMyTeam, loadNext, loadOwnerName, type Award, type CabinetOwner, type Holder, type Next } from "./api";
import { isNew } from "./opened";
import { otherTimes } from "./record";

/** An award, or one that is still to be earned. */
export type Subject =
  | { kind: "award"; award: Award; /** My own, or my squad's. */ mine: boolean }
  | { kind: "goal"; def: AchievementDefinition; toward: Toward | null };

/** What goes with it. A part that can't be read is left out. */
export type Around = {
  /** Whose it is. */
  name?: string | null;
  /** My workout that reached it. */
  workout?: MyWorkout | null;
  next?: Next | null;
  /** The other times it was earned. */
  others?: EarnedAchievement[] | null;
  /** Who in my squad has the same. */
  holders?: Holder[] | null;
  /** The one I show next to my name. */
  featured?: string | null;
};

type Team = Awaited<ReturnType<typeof loadMyTeam>> | null;

/** An award has a number, and what can be earned has a name: "workouts_50". */
const isKey = (id: string) => /^[a-z0-9_]+$/.test(id);

/** What can be earned, or my latest award of it once I have one. `owner` is me or my squad, null without a squad. */
async function loadGoal(key: string, owner: CabinetOwner | null): Promise<Subject | null> {
  const [defs, progress, cabinet] = await Promise.all([loadDefinitions(), loadAchievementProgress(), owner && loadCabinet(owner)]);
  const earned = cabinet?.earned.find((e) => e.definition_key === key);
  const award = earned && knownAward(earned.id);
  if (award) return { kind: "award", award, mine: true };
  const def = defs.get(key);
  return def ? { kind: "goal", def, toward: progress && progressToward(def, progress) } : null;
}

async function loadSubject(kind: CabinetOwner["kind"], id: string, userId: string, team: Promise<Team>): Promise<Subject | null> {
  const mine = async () => (kind === "athlete" ? userId : ((await team)?.squadId ?? null));
  if (isKey(id)) {
    const owner = await mine();
    return loadGoal(id, owner ? { kind, id: owner } : null);
  }
  const [award, me] = await Promise.all([loadAward(kind, id), mine()]);
  return award && { kind: "award", award, mine: award.owner.id === me };
}

const partsOf = (subject: Subject, userId: string, team: Team) => {
  const award = subject.kind === "award" ? subject.award : null;
  const def = subject.kind === "award" ? subject.award.def : subject.def;
  const athletes = def.subject === "athlete";
  const own = subject.kind === "award" && subject.mine;
  const cabinet = award && loadCabinet(award.owner);
  // A title has one winner, and so does every award of a month that goes to the first.
  const mates = athletes && !def.exclusive && team ? team.ids.filter((id) => id !== award?.owner.id) : [];
  return {
    ...(award && cabinet ? { name: part("whose it is", loadOwnerName(award.owner)), others: part("the other times", cabinet.then(({ earned }) => otherTimes(earned, award.award))) } : {}),
    ...(award && cabinet && own && !award.award.period_id
      ? { workout: part("the workout behind it", loadMyWorkoutOf(award.award.earned_at)), next: part("what comes next", loadNext(award.def, cabinet)) }
      : {}),
    ...(own && athletes ? { featured: part("your badge", loadMyFeatured(userId)) } : {}),
    holders: part("your squad", loadHolders(def.key, award?.award.period_id ?? null, mates)),
  };
};

/** What an achievement's page shows: first the achievement, then all that goes with it at once. */
export function useAchievement(kind: CabinetOwner["kind"], id: string, userId: string) {
  const serial = useRef(0);
  const [subject, setSubject] = useState<Subject | null | undefined>(() => {
    const award = knownAward(id);
    // Whether a squad is mine is asked first where its colors depend on it.
    return award && (kind === "athlete" || !isNew(award.award)) ? { kind: "award", award, mine: kind === "athlete" && award.owner.id === userId } : undefined;
  });
  const [around, setAround] = useState<Around | null>(null);
  const [failed, setFailed] = useState<{ message: string; offline: boolean } | null>(null);

  const load = useCallback(async () => {
    const request = ++serial.current;
    const current = () => request === serial.current;
    try {
      const team = loadMyTeam().catch(() => null);
      const next = await loadSubject(kind, id, userId, team);
      if (!current()) return;
      setSubject(next);
      const rest = next && (await readParts(partsOf(next, userId, await team)));
      if (!current()) return;
      setAround((last) => (rest ? { ...last, ...Object.fromEntries(Object.entries(rest.parts).filter(([key]) => !rest.missing.includes(key))) } : null));
      setFailed(rest?.error ? { message: rest.error, offline: rest.offline } : null);
    } catch (e) {
      if (current()) setFailed({ message: loadErrorMessage("this achievement", e), offline: isOffline(e) });
    }
  }, [kind, id, userId]);

  useShown(useCallback(() => void load(), [load]));

  return { subject, around, failed, reload: () => void load(), setFeatured: (featured: string | null) => setAround((last) => ({ ...last, featured })) };
}
