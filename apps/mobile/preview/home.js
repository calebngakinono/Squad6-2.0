// Imported only by the isolated Metro project built by scripts/preview-design.mjs.
// The preview never reads a device store, calls Supabase or creates a workout.
import { useEffect, useState } from "react";
import { Alert, Image } from "react-native";
import { addDays, seasonOf } from "@squad-six/shared";

const scenario = "TRAINING_SAMPLE";
const date = {
  opening: "2026-12-01", closing: "2027-02-28", spring: "2027-04-16",
  summer: "2027-07-16", fall: "2027-10-15",
}[scenario] ?? "2027-01-15";
const monday = addDays(date, -((new Date(date + "T12:00:00").getDay() + 6) % 7));
const season = seasonOf(date);
const setup = scenario === "new";
const standalone = setup || scenario === "solo";
const noPoints = setup || scenario === "opening";
const finished = scenario === "done" || scenario === "pending";
const live = ["active", "paused"].includes(scenario);
const faces = [
  require("../../../supabase/demo/media/avatars/face-1.jpg"),
  require("../../../supabase/demo/media/avatars/face-2.jpg"),
  require("../../../supabase/demo/media/avatars/face-8.jpg"),
  require("../../../supabase/demo/media/avatars/face-7.jpg"),
  require("../../../supabase/demo/media/avatars/face-6.jpg"),
  require("../../../supabase/demo/media/avatars/face-4.jpg"),
];
const names = ["Maya Lee", "Jules Kim", "Andre Reyes", "Noor Khan", "Eli Davis", "Sam Patel"];
if (scenario === "names") names[2] = "Alexandria-Marie Fernández";
const members = names.slice(0, scenario === "partial" ? 4 : 6).map((name, i) => ({ name, userId: String(i) }));
const dates = noPoints ? [] : [monday, addDays(monday, 2), ...(scenario === "done" ? [date] : [])];
const plan = {
  title: scenario === "names" ? "Upper body strength and conditioning" : "Full body C",
  items: ["Split squat", "Incline dumbbell press", "Dumbbell row", "Hip thrust", "Lateral raise", "Cable crunch"].map((name, i) => ({
    id: String(i), name, measure: "reps", restS: [120, 120, 90, 90, 60, 60][i], sets: Array(i < 4 ? 3 : 2).fill({}),
  })),
};
const read = async (value) => {
  if (scenario === "offline") throw new Error("Network request failed");
  if (scenario === "loading") return new Promise(() => {});
  return value;
};

export const useSession = () => ({ session: { user: { id: "0" } } });
export const deviceToday = () => date;
export const currentSeason = () => season;
export const takeRouteAfterOnboarding = () => null;
export const readPendingInvite = async () => null;
export const useAvatarPaths = () => scenario === "names" || setup ? {} : Object.fromEntries(faces.map((_, i) => [i, String(i)]));
export const useSquadPhotoPaths = () => ({});
export const usePhotoUrl = (_, path) => path == null ? null : Image.resolveAssetSource(faces[Number(path)]).uri;
export const useUnread = () => 0;
export const reportProfilePhoto = () => {};
export const reportSquadPhoto = () => {};
export const syncImports = async () => {};
export const usePendingImports = () => [];
export const hydrateWorkout = async () => {};
export const squadApi = {};
export const loadSquadHome = () => scenario === "error" ? Promise.reject(new Error("Server unavailable")) :
  read(standalone ? { kind: "no-squad", pending: [] } :
    { kind: "in-squad", squad: { id: "team", name: scenario === "names" ? "Front Range Early Morning Running Club" : "Early Birds", members, requests: [] } });
export const loadWeekGoals = () => read([{ is_me: true, display_name: names[0], weekly_goal: 3, week_start: monday, days_this_week: dates.length }]);
export const loadMyWorkouts = () => read(dates.map((local_date, i) => ({
  local_date, state: "accepted", id: String(i), activity: "strength", active_seconds: 2100, workout_scores: { status: "accepted", total: 180 },
})).reverse());
export const loadSquadActivity = () => read((standalone || noPoints ? [] : [1, 2, ...(scenario === "done" ? [0] : [])]).map((i) => ({
  is_me: !i, display_name: names[i], user_id: String(i), activity: i === 2 ? "run" : "strength",
  local_date: date, active_minutes: i === 2 ? 32 : 50, status: "accepted", points: i === 1 ? 218 : 180,
})));
export const loadMyProgress = () => read({ period_name: season.name, season_points: noPoints ? 0 : 1684, season_workouts: noPoints ? 0 : 8, goal_streak: noPoints ? 0 : 2 });
export const loadLeaderboard = (board) => {
  const me = board === "athletes";
  return read(!me && standalone ? [] : [{
    period_id: season.id, is_me: true, subject_id: me ? "0" : "team", city: "Denver",
    rank: noPoints ? null : me ? 42 : 8, is_ranked: !noPoints, points: noPoints ? 0 : me ? 1684 : 9984,
    points_to_next: noPoints ? null : me ? 37 : 102,
  }]);
};
export const useGymToday = () => setup ? null : {
  method: "gym", plan, planDay: 2, day: { kind: ["done", "rest", "missed", "returning", "first"].includes(scenario) ? scenario : "train", nextWeekday: 1 },
};
const starts = new Set();
export function useWorkout() {
  const [started, setStarted] = useState(live || finished);
  useEffect(() => {
    starts.add(setStarted);
    return () => { starts.delete(setStarted); };
  }, []);
  return {
    ready: true, health: { available: scenario === "disconnected", connected: false },
    pending: scenario === "pending" ? 1 : 0, score: scenario === "done" ? { status: "accepted", total: 180 } : null,
    workout: started ? { activity: "strength", plan, sets: [{}, {}], events: [
      { kind: "start" }, ...(finished ? [{ kind: "finish" }] : scenario === "paused" ? [{ kind: "pause" }] : []),
    ] } : null,
  };
}
export const startStrength = () => starts.forEach((setStarted) => setStarted(true));
export const previewPlan = () => Alert.alert(plan.title, plan.items.map((item) => item.name).join("\n"));
