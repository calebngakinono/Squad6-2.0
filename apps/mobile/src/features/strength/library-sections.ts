import { alternativesFor, canDo, EXERCISES, exerciseByName, MUSCLE_LABEL, type Exercise, type Kit, type Measure, type Muscle } from "./library";
import type { SetValues } from "./records";
import { sameName, searchExercises } from "./search";

// What the exercise library and the picker show, in which order. Pure, so it is unit-tested.

export type LibraryEntry = {
  name: string;
  /** Undefined for one the person made themselves. */
  exercise?: Exercise;
  measure: Measure;
  /** What was lifted the last time, in "Done lately". */
  sets?: readonly SetValues[];
};
export type LibrarySection = { key: string; title: string | null; data: LibraryEntry[] };

export type SectionInput = {
  query: string;
  muscle: Muscle | null;
  /** Also show what needs equipment they don't have. */
  anyKit: boolean;
  kit: Kit;
  /** Left out of the program because it hurt: never suggested, still in the list. */
  hurt: readonly string[];
  /** Newest first. */
  lately: readonly { name: string; sets: readonly SetValues[] }[];
  own: readonly { name: string; measure: Measure }[];
  /** The exercise to replace, when it is one of the library's. */
  swapFrom: Exercise | null;
};

export type Library = {
  sections: LibrarySection[];
  /** How many more there are with other equipment. */
  hidden: number;
  /** How many the search finds that train other muscles than the chosen one. */
  elsewhere: number;
  /** The name to make a new exercise with, when there is none like it yet. */
  create: string | null;
};

const SWAPS = 5;
const entry = (exercise: Exercise): LibraryEntry => ({ name: exercise.name, exercise, measure: exercise.measure });

export function librarySections({ query, muscle, anyKit, kit, hurt, lately, own, swapFrom }: SectionInput): Library {
  const typed = query.trim().replace(/\s+/g, " ");
  const usable = (e: Exercise) => anyKit || canDo(e, kit);
  const found = typed ? searchExercises(typed) : EXERCISES;
  const wanted = found.filter((e) => muscle === null || e.muscles.includes(muscle));
  const shown = wanted.filter(usable);
  const hidden = wanted.length - shown.length;
  const some = (s: LibrarySection) => s.data.length > 0;

  if (typed) {
    // Their own have no muscles, so they are never under a chosen one.
    const mine = own.filter((c) => c.name.toLowerCase().includes(typed.toLowerCase()) || sameName(c.name, typed));
    const taken = EXERCISES.some((e) => sameName(e.name, typed)) || own.some((c) => sameName(c.name, typed));
    return {
      sections: [{ key: "found", title: null, data: [...shown.map(entry), ...(muscle === null ? mine : [])] }].filter(some),
      hidden,
      elsewhere: muscle === null ? 0 : found.filter(usable).length - shown.length + mine.length,
      create: taken ? null : typed.charAt(0).toUpperCase() + typed.slice(1),
    };
  }

  if (muscle !== null) {
    const label = MUSCLE_LABEL[muscle];
    return {
      sections: [
        { key: muscle, title: label, data: shown.filter((e) => e.muscles[0] === muscle).map(entry) },
        { key: "also", title: `Also work your ${label.toLowerCase()}`, data: shown.filter((e) => e.muscles[0] !== muscle).map(entry) },
      ].filter(some),
      hidden,
      elsewhere: 0,
      create: null,
    };
  }

  const muscles = (Object.keys(MUSCLE_LABEL) as Muscle[]).sort((a, b) => Number(b === swapFrom?.muscles[0]) - Number(a === swapFrom?.muscles[0]));
  return {
    sections: [
      ...(swapFrom
        ? [{ key: "swaps", title: "Closest matches", data: alternativesFor(swapFrom, kit, hurt).slice(0, SWAPS).map(entry) }]
        : [{ key: "lately", title: "Done lately", data: lately.map(({ name, sets }) => ({ ...(exerciseByName(name) ? entry(exerciseByName(name)!) : { name, measure: timed(sets) }), sets })) }]),
      { key: "own", title: "Made by you", data: [...own] },
      ...muscles.map((m) => ({ key: m, title: MUSCLE_LABEL[m], data: shown.filter((e) => e.muscles[0] === m && e.id !== swapFrom?.id).map(entry) })),
    ].filter(some),
    hidden,
    elsewhere: 0,
    create: null,
  };
}

const timed = (sets: readonly SetValues[]): Measure => (sets.some((s) => s.seconds != null) ? "time" : "reps");
