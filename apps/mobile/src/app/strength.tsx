import { router } from "expo-router";
import { useState } from "react";
import { useSession } from "@/lib/session";
import { pickOwnExercises } from "@/features/strength/actions";
import { ReadyView } from "@/features/strength/ready-view";
import {
  answersFrom,
  setupFrom,
  type Answers,
} from "@/features/strength/setup";
import { SetupFlow } from "@/features/strength/setup-flow";
import { savePrefs, saveSetup, useStrength } from "@/features/strength/store";

// Gym: the first time, a few setup questions (equipment, experience, plan or not, then the goal and days
// or today's focus). The answers are remembered, so afterwards this opens straight on today's session.
// Finishing the questions lands on that ready screen too, never on a screen further in, so the flow
// ends where it will start next time. "Change setup" asks again; "Train something else" asks only
// today's focus and shows it on the ready screen. Nothing here starts the timer until Start or Just start.
export default function GymScreen() {
  const { session } = useSession();
  const s = useStrength(session!.user.id);
  const setup = s.prefs.setup;
  const [asking, setAsking] = useState<"setup" | "today" | null>(
    setup ? null : "setup",
  );
  // Today's focus when it differs from the plan (a weekly plan keeps its place; this is just today).
  const [todayFocus, setTodayFocus] = useState<string | null>(null);

  function finishSetup(a: Answers) {
    const next = setupFrom(a);
    if (!next || !a.method || !a.level) return;
    if (a.method === "gym" ? !a.access : !a.equipment) return;
    saveSetup(next, a.level, a.method === "gym" ? { method: "gym", access: a.access } : { method: "bodyweight", equipment: a.equipment });
    setTodayFocus(null);
    setAsking(null);
    if (next.mode === "free" && next.focus === null) pickOwnExercises();
  }

  function finishToday(a: Answers) {
    setAsking(null);
    if (a.focus === null || a.focus === undefined) return pickOwnExercises();
    // Without a plan, today's pick becomes the usual focus; with one, it is only for today.
    if (setup?.mode === "free") {
      savePrefs({ setup: { mode: "free", focus: a.focus } });
      setTodayFocus(null);
    } else {
      setTodayFocus(a.focus);
    }
  }

  if (asking || !setup) {
    const today = asking === "today" && !!setup;
    return (
      <SetupFlow
        key={asking ?? "setup"}
        initial={
          today
            ? {
                focus:
                  todayFocus ??
                  (setup?.mode === "free" ? setup.focus : undefined),
              }
            : answersFrom({
                access: s.prefs.access,
                level: s.prefs.level,
                setup,
                method: s.prefs.method,
                equipment: s.prefs.equipment,
              })
        }
        todayOnly={today}
        onCancel={() => (setup ? setAsking(null) : router.back())}
        onDone={today ? finishToday : finishSetup}
      />
    );
  }

  return (
    <ReadyView
      userId={session!.user.id}
      setup={setup}
      todayFocus={todayFocus}
      onBackToPlan={() => setTodayFocus(null)}
      onPickFocus={() => setAsking("today")}
      onChangeSetup={() => setAsking("setup")}
    />
  );
}
