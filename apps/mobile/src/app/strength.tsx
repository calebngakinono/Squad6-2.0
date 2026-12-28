import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { loadSettings } from "@/features/settings/api";
import { pickOwnExercises } from "@/features/strength/actions";
import { clearDrafts } from "@/features/strength/draft";
import { ProgramView } from "@/features/strength/program-view";
import { answersFrom, setupFrom, type Answers } from "@/features/strength/setup";
import { SetupFlow } from "@/features/strength/setup-flow";
import { saveSetup, useStrength } from "@/features/strength/store";

// The training program. The first time, the setup questions; the answers are remembered, so afterwards this opens
// straight on the next session (program-view.tsx). "Change setup" opens the answers again, from here or straight from
// Home (`?setup=change`); "Another muscle group" asks only what to train today. Nothing here starts the timer until Start.
export default function TrainingProgramScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const s = useStrength(userId);
  const setup = s.prefs.setup;
  const direct = useLocalSearchParams<{ setup?: string }>().setup === "change";
  const [asking, setAsking] = useState<"setup" | "today" | null>(direct ? "setup" : null);
  // A focus for today only; the program keeps its place.
  const [todayFocus, setTodayFocus] = useState<string | null>(null);
  // How many days a week they committed to in the account's onboarding, to pre-select the days the first time.
  const [commitment, setCommitment] = useState<number | null>(null);
  useEffect(() => {
    if (setup) return;
    let live = true;
    loadSettings(userId)
      .then((x) => live && setCommitment(x.weeklyCommitment))
      .catch(() => {}); // offline: the days simply start unselected
    return () => {
      live = false;
    };
  }, [userId, setup]);

  function finishSetup(a: Answers) {
    const next = setupFrom(a);
    if (!next || !a.method || !a.level) return;
    if (a.method === "gym" ? !a.access : !a.equipment) return;
    saveSetup(next, a.level, a.method === "gym" ? { method: "gym", access: a.access } : { method: "bodyweight", equipment: a.equipment });
    clearDrafts();
    setTodayFocus(null);
    setAsking(null);
    router.setParams({ setup: undefined });
  }

  function finishToday(a: Answers) {
    setAsking(null);
    if (a.focus === null || a.focus === undefined) return pickOwnExercises();
    setTodayFocus(a.focus);
  }

  if (asking || !setup) {
    const today = asking === "today" && !!setup;
    return (
      <SetupFlow
        key={asking ?? "setup"}
        userId={userId}
        saved={!!setup && !today}
        initial={
          today
            ? { focus: todayFocus ?? undefined }
            : answersFrom({
                access: s.prefs.access,
                level: s.prefs.level,
                setup,
                method: s.prefs.method,
                equipment: s.prefs.equipment,
              })
        }
        todayOnly={today}
        suggestedDays={commitment}
        onCancel={() => (!setup || (direct && !today) ? router.back() : setAsking(null))}
        onDone={today ? finishToday : finishSetup}
      />
    );
  }

  return (
    <ProgramView
      userId={userId}
      setup={setup}
      todayFocus={todayFocus}
      onBackToPlan={() => setTodayFocus(null)}
      onPickFocus={() => setAsking("today")}
      onChangeSetup={() => setAsking("setup")}
    />
  );
}
