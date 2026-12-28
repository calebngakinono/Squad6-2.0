import manifest from "./videos.json";

// Exercise videos from wger.de (an open-source exercise database). Every clip in videos.json is by
// "Goulart", licensed CC BY-SA 4.0, which allows showing and re-hosting it with credit: the video
// screen names the author, the source and the license. Matched to our library by hand (same exercise with
// the same equipment, looked at and not only read by name; the smallest clear clip).
//
// We host our own copies, re-encoded small for phones (568×320 H.264, silent, about a tenth of the
// size), in the public `exercise-videos` bucket; scripts/exercise-videos/sync.mjs makes and uploads
// them. Only the format changes (allowed by the license). When our copy is missing in an environment,
// the app plays the original from wger.de instead.

export type ExerciseVideo = {
  id: string;
  /** The original on wger.de. */
  source: string;
  author: string;
  wgerName: string;
  wgerExercise: number;
  seconds: number;
  sourceMb: number;
  /** Size of our re-encoded copy; null until the sync script has made it. */
  hostedMb: number | null;
};

/** Bump (and re-run the sync script) when the encoding changes, so phones don't keep an old cached file. */
export const VIDEO_VERSION = 1;
export const VIDEO_BUCKET = "exercise-videos";
export const VIDEO_LICENSE = { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" };

const VIDEOS = manifest as Record<string, Omit<ExerciseVideo, "id">>;

export const videoFor = (exerciseId: string | null | undefined): ExerciseVideo | undefined =>
  exerciseId && VIDEOS[exerciseId] ? { id: exerciseId, ...VIDEOS[exerciseId] } : undefined;

export const hostedPath = (id: string) => `${id}.v${VIDEO_VERSION}.mp4`;

/** Where to play from, in order: our small copy, then the original on wger.de. */
export function videoSources(v: ExerciseVideo, supabaseUrl: string): { url: string; mb: number }[] {
  const base = supabaseUrl.replace(/\/+$/, "");
  return [
    ...(v.hostedMb != null ? [{ url: `${base}/storage/v1/object/public/${VIDEO_BUCKET}/${hostedPath(v.id)}`, mb: v.hostedMb }] : []),
    { url: v.source, mb: v.sourceMb },
  ];
}

/** The exercise's page on wger.de, linked from the credit line. */
export const wgerPage = (v: ExerciseVideo) => `https://wger.de/en/exercise/${v.wgerExercise}/view/`;

export const videoExerciseIds = () => Object.keys(VIDEOS);
