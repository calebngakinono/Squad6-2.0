import { router } from "expo-router";
import { useState } from "react";
import { useSession } from "@/lib/session";
import { pickOwnExercises, previewPlan } from "@/features/strength/actions";
import { ReadyView } from "@/features/strength/ready-view";
import { answersFrom, goalOf, setupFrom, type Answers } from "@/features/strength/setup";
import { SetupFlow } from "@/features/strength/setup-flow";
import { newId, savePrefs, saveSetup, useStrength } from "@/features/strength/store";
import { focusById, suggestWorkout } from "@/features/strength/templates";

// Strength: the first time, a few setup questions (equipment, experience, plan or not, then the goal and
// days or today's focus). The answers are remembered, so afterwards this opens straight on today's
// session. "Change setup" asks again; "Train something else" asks only today's focus. Nothing here
// starts the timer until the person taps Start or Just start.
export default function StrengthScreen() {
  const { session } = useSession();
  const s = useStrength(session!.user.id);
  const setup = s.prefs.setup;
  const [asking, setAsking] = useState<"setup" | "today" | null>(setup ? null : "setup");

  /** Today's suggested workout for a focus, ready to look over and start. */
  const openFocus = (focusId: string | null | undefined) => {
    const focus = focusById(focusId);
    if (!focus) return pickOwnExercises();
    previewPlan({ plan: suggestWorkout(focus, s.prefs.access, { level: s.level, unit: s.unit, history: s.history, newId, goal: goalOf(s.prefs.setup) }), routineId: null });
  };

  function finishSetup(a: Answers) {
    const next = setupFrom(a);
    if (!next || !a.access || !a.level) return;
    saveSetup(next, a.access, a.level);
    setAsking(null);
    // Without a plan, the last question was today's focus: show that workout straight away.
    if (next.mode === "free") openFocus(next.focus);
  }

  function finishToday(a: Answers) {
    setAsking(null);
    // Without a plan, today's pick becomes the usual focus.
    if (setup?.mode === "free" && a.focus) savePrefs({ setup: { mode: "free", focus: a.focus } });
    openFocus(a.focus);
  }

  if (asking || !setup) {
    const today = asking === "today" && !!setup;
    return (
      <SetupFlow
        key={asking ?? "setup"}
        initial={today ? {} : answersFrom({ access: s.prefs.access, level: s.prefs.level, setup })}
        todayOnly={today}
        onCancel={() => (setup ? setAsking(null) : router.back())}
        onDone={today ? finishToday : finishSetup}
      />
    );
  }

  return <ReadyView userId={session!.user.id} setup={setup} onPickFocus={() => setAsking("today")} onChangeSetup={() => setAsking("setup")} />;
}
