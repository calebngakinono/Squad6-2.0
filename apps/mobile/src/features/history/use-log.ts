import { seasonOf, type Period } from "@squad-six/shared";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { loadMyProgress } from "@/features/progress/api";
import { loadErrorMessage } from "@/lib/errors";
import { deviceToday } from "@/lib/today";
import { loadFirstWorkoutDate, loadWorkoutsIn } from "./api";
import { seasonsSince, type SeasonLog } from "./log";

/** A season's workouts, with the points the server says it earned. */
async function readSeason(period: Period): Promise<SeasonLog> {
  const [workouts, progress] = await Promise.all([loadWorkoutsIn(period), loadMyProgress(period.id).catch(() => null)]);
  return { period, workouts, points: progress?.season_points ?? null };
}

/** The first of these seasons that has a workout in it, and the ones after it that are still to be read. */
async function readNext(older: readonly Period[]): Promise<{ season: SeasonLog | null; left: Period[] }> {
  for (const [i, period] of older.entries()) {
    const season = await readSeason(period);
    if (season.workouts.length > 0) return { season, left: older.slice(i + 1) };
  }
  return { season: null, left: [] };
}

type Log = {
  /** This season first, then the older ones read so far. */
  seasons: SeasonLog[];
  /** Older seasons that haven't been read yet, newest first. */
  left: Period[];
  /** The day of the very first workout. */
  first: string | null;
};

/** My training log, a season at a time: this one first, and the one before it whenever `more` is asked for. */
export function useTrainingLog() {
  const [log, setLog] = useState<Log | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [reading, setReading] = useState(false);
  const busy = useRef(false);
  /** Goes up when the log starts over, so an older season still on its way isn't added to the new one. */
  const round = useRef(0);

  /** From the top. */
  const start = useCallback(async () => {
    const mine = ++round.current;
    try {
      const today = deviceToday();
      const [first, current] = await Promise.all([loadFirstWorkoutDate(), readSeason(seasonOf(today))]);
      const older = seasonsSince(first, today).slice(1);
      // Nothing yet this season: straight on to the last one there is something in.
      const { season, left } = current.workouts.length > 0 ? { season: null, left: older } : await readNext(older);
      if (mine !== round.current) return;
      setLog({ seasons: season ? [current, season] : [current], left, first });
      setError(null);
    } catch (e) {
      if (mine === round.current) setError(loadErrorMessage("your workouts", e));
    }
  }, []);

  /** Back from a workout, which may have been scored again meanwhile: this season once more, in its place. */
  const again = useCallback(async () => {
    const mine = round.current;
    const current = await readSeason(seasonOf(deviceToday())).catch(() => null);
    if (current && mine === round.current) setLog((l) => (l && l.seasons[0].period.id === current.period.id ? { ...l, seasons: [current, ...l.seasons.slice(1)] } : l));
  }, []);

  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      void (opened.current ? again() : start());
      opened.current = true;
    }, [again, start]),
  );

  async function refresh() {
    setRefreshing(true);
    await start();
    setRefreshing(false);
  }

  async function more() {
    if (busy.current || !log || log.left.length === 0) return;
    const mine = round.current;
    busy.current = true;
    setReading(true);
    try {
      const { season, left } = await readNext(log.left);
      if (mine === round.current) {
        setLog((l) => l && { ...l, seasons: season ? [...l.seasons, season] : l.seasons, left });
        setError(null);
      }
    } catch (e) {
      if (mine === round.current) setError(loadErrorMessage("your older workouts", e));
    } finally {
      busy.current = false;
      setReading(false);
    }
  }

  return { seasons: log?.seasons ?? null, first: log?.first ?? null, done: log !== null && log.left.length === 0, error, refreshing, reading, refresh, more, retry: () => void (log ? more() : start()) };
}
