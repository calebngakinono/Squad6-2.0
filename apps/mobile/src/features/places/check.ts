import { placeAt } from "@squad-six/shared";
import { loadPlaces, setWorkoutPlace } from "./api";
import { loadSpot, readLocation } from "./spots";

/**
 * The gym check when a workout starts: if any of my places has the check on and a saved spot on this phone,
 * take one reading (without asking for permission) and, if it's at one of them, mark the workout as done
 * there. Never blocks or fails the workout; any problem just means no check.
 */
export async function checkPlaceAtStart(sessionId: string): Promise<void> {
  try {
    const places = (await loadPlaces()).filter((p) => p.location_check);
    if (places.length === 0) return;
    const withSpots = (await Promise.all(places.map(async (p) => ({ ...p, spot: await loadSpot(p.id) })))).flatMap((p) =>
      p.spot ? [{ ...p, spot: p.spot }] : [],
    );
    if (withSpots.length === 0) return;
    const result = await readLocation(false);
    if (!result.ok) return;
    const here = placeAt(withSpots, result.reading);
    if (here) await setWorkoutPlace(sessionId, here.id, true);
  } catch {
    // No check this time.
  }
}
