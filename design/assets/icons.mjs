// The app's own signs, on a 24 × 24 grid. One line weight, and one solid disc in every sign: on a person it is the
// head, everywhere else it is the sun. Platform actions (close, share, search, back) stay the platform's own symbols.
//
// line: drawn as strokes. solid: filled. on: the same two for a chosen tab, where it differs.
export const LINE = 1.8;
export const dot = (x, y, r) => `M${+(x - r).toFixed(2)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// A point at a distance and angle from the middle, angle 0 pointing up.
const at = (r, deg, cx = 12, cy = 12) => { const a = (deg * Math.PI) / 180; return `${+(cx + r * Math.sin(a)).toFixed(2)} ${+(cy - r * Math.cos(a)).toFixed(2)}`; };
const six = [0, 60, 120, 180, 240, 300];
const petals = [36, 108, 180, 252, 324];
export const icons = {
  // Tabs
  home: {
    line: ["M2.8 11.6 12 3.6l9.2 8", "M5.4 9.6V20.2H18.6V9.6"],
    solid: [dot(12, 14, 2.6)],
    on: { line: ["M2.8 11.6 12 3.6l9.2 8"], solid: [`M12 5.4 4.5 11.9V21.1H19.5V11.9Z${dot(12, 14.6, 2.6)}`] },
  },
  squad: {
    line: ["M7.2 20v-2a4.8 4.8 0 0 1 9.6 0v2", "M5.8 12.8a4 4 0 0 0-3.9 4v1.4", "M18.2 12.8a4 4 0 0 1 3.9 4v1.4"],
    solid: [dot(12, 7.4, 3), dot(5.2, 8.6, 2.1), dot(18.8, 8.6, 2.1)],
    on: { line: [], solid: [dot(12, 7.4, 3), dot(5.2, 8.6, 2.1), dot(18.8, 8.6, 2.1), "M6.3 20.6V18a5.7 5.7 0 0 1 11.4 0v2.6Z", "M1 18.6v-1.8a4.9 4.9 0 0 1 5.6-4.8A7.4 7.4 0 0 0 4.7 17v1.6Z", "M23 18.6v-1.8a4.9 4.9 0 0 0-5.6-4.8A7.4 7.4 0 0 1 19.3 17v1.6Z"] },
  },
  standings: {
    line: ["M9 20.2V11.4h6v8.8", "M9 14.8H3.4v5.4h17.2v-3H15"],
    solid: [dot(12, 6, 2.8)],
    on: { line: [], solid: [dot(12, 6, 2.8), "M8.1 10.5h7.8v5.8h5.6v4.8h-19v-7.2h5.6Z"] },
  },
  nutrition: {
    line: ["M3.2 12.6H20.8a8.8 8.2 0 0 1-17.6 0Z"],
    solid: ["M7 10.4a5 5 0 0 1 10 0Z"],
    on: { line: [], solid: ["M7 10.4a5 5 0 0 1 10 0Z", "M2.3 11.9h19.4v.7a9.7 9.1 0 0 1-19.4 0Z"] },
  },
  social: {
    line: ["M3.6 4H20.4V16.8H11.4L7 20.8V16.8H3.6Z", "M3.6 15.4 9 10l4 4 2.4-2.2 5 4.4"],
    solid: [dot(15.6, 8, 1.8)],
    on: { line: [], solid: [`M2.7 3.1H21.3V17.7H11.7L6.1 22.8V17.7H2.7Z${dot(15.6, 7.6, 1.9)}M4.6 15.8 9.2 10.2l3.6 4 2.6-2.2 4 3.8Z`] },
  },
  // Activities
  run: { line: ["M13.4 8 10.9 13.4l4 2.7-1.2 5", "M10.9 13.4 9.2 17.4 4.4 18.2", "M6.8 11.8 9 8.4l4.4-.4 2.8 3.2 3.4-.8"], solid: [dot(15.3, 4.3, 2.3)] },
  walk: { line: ["M12.3 7.8 11.6 13.8l2.8 3.2.9 4.4", "M11.6 13.8 10.6 17.6 7.6 21.2", "M8.4 13 9.2 9.6l3.1-1.8 2.7 3.4 2.8.9"], solid: [dot(12.9, 4, 2.3)] },
  hike: { line: ["M11.6 8 10.6 14l2.8 3 .6 4.4", "M10.6 14 9.4 17.8 6.2 21.4", "M11.6 8 14.6 11.4h2.6", "M17.8 8.2V21.4", "M8.6 7.4 6 8.2 5 13.4l2.8.6"], solid: [dot(12.6, 4.2, 2.3)] },
  cycle: { line: [dot(5.4, 17, 3.7), dot(18.6, 17, 3.7), "M16.2 11.4H13L10.4 8.4 7.8 11.6l4.2 2.2v4.6"], solid: [dot(14.4, 5, 2.3)] },
  swim: { line: ["M3 9.8 8.4 6.6l5.2 6.6", "M2.4 16q2.4-2 4.8 0t4.8 0 4.8 0 4.8 0", "M2.4 20q2.4-2 4.8 0t4.8 0 4.8 0 4.8 0"], solid: [dot(17.4, 10.4, 2.3)] },
  strength: { line: ["M2.6 5.2H21.4", "M5 2.4V8", "M19 2.4V8", "M8 5.2 7.6 10.6 12 13.4 16.4 10.6 16 5.2", "M12 13.4V16l-3 5.4", "M12 16l3 5.4"], solid: [dot(12, 8.6, 2.2)] },
  hiit: { line: ["M4.6 4.4 9 9h6l4.4-4.6", "M12 9v4.6L7.2 19", "M12 13.6 16.8 19", "M4.6 21.8h3.2", "M10.4 21.8h3.2", "M16.2 21.8h3.2"], solid: [dot(12, 4.4, 2.3)] },
  yoga: { line: ["M4.6 15.4 8 14 9.6 9.4H14.4L16 14l3.4 1.4", "M9.4 15.6 3.8 19.2 13.4 20.8", "M14.6 15.6l5.6 3.6-9.6 1.6"], solid: [dot(12, 5, 2.4)] },
  indoor_cardio: { line: ["M2.6 21.2 18.8 19.6 21 8.4H17.2", "M10.2 8.2 8.4 13l3.8 2.2-1 4", "M8.4 13 6.8 16.2l-3.4.6", "M10.2 8.2l2.8 2.8 3-.6"], solid: [dot(12, 4.6, 2.3)] },
  timer: { line: [dot(12, 13.4, 7.6), "M9.4 2.8h5.2", "M12 2.8v3", "M12 13.4l3.6-3.6"], solid: [dot(12, 13.4, 2.3)] },
  // Seasons
  winter: { line: six.flatMap((a) => [`M${at(4.8, a)}L${at(10, a)}`, `M${at(9.6, a - 17)}L${at(6.9, a)}L${at(9.6, a + 17)}`]), solid: [dot(12, 12, 2.4)] },
  spring: { line: [`M${at(6.7, -36, 12, 12.4)}${petals.map((a) => `A4.1 4.1 0 0 1 ${at(6.7, a, 12, 12.4)}`).join("")}Z`], solid: [dot(12, 12.4, 2.6)] },
  summer: { line: ["M2.4 16q2.4-2 4.8 0t4.8 0 4.8 0 4.8 0", "M2.4 20q2.4-2 4.8 0t4.8 0 4.8 0 4.8 0"], solid: [dot(12, 8.2, 4.6)] },
  fall: { line: ["M3.4 21.4 11 13", "M6.2 18.4C2.6 12.6 5.6 7.4 14.8 6.8 16.2 16.4 11.6 20.8 6.2 18.4Z"], solid: ["M12.6 5.1A4.6 4.6 0 1 1 17 11.4 19 19 0 0 0 16.5 5.2Z"] },
  // A planned week: an outline until it is done, the squad in a huddle, and a moon for a day off
  training: { line: [dot(12, 12, 8.1)], solid: [] },
  together: { line: [], solid: six.map((a) => dot(...at(6.9, a + 30).split(" ").map(Number), 3.2)) },
  rest: { line: [], solid: ["M10.19 3.92A8.9 8.9 0 1 0 19.56 14.36 7.1 7.1 0 0 1 10.19 3.92Z"] },
  // Competition
  cup: { line: ["M7 3.8h10v6.4a5 5 0 0 1-10 0Z", "M7 5.8H3.8v1.4a3.6 3.6 0 0 0 3.6 3.6", "M17 5.8h3.2v1.4a3.6 3.6 0 0 1-3.6 3.6", "M12 15.2v5", "M8 20.4h8"], solid: [dot(12, 8.6, 2.2)] },
  medal: { line: [dot(12, 15.4, 5.6), "M9 10.4 5.6 3.2h4.6L12 7.2 13.8 3.2h4.6L15 10.4"], solid: [dot(12, 15.4, 2.2)] },
  // Only ever a few points high, so they have no disc
  up: { line: [], solid: ["M10.2 5.2a2.1 2.1 0 0 1 3.6 0l7.4 12.3a2.1 2.1 0 0 1-1.8 3.2H4.6a2.1 2.1 0 0 1-1.8-3.2Z"] },
  down: { line: [], solid: ["M10.2 18.8a2.1 2.1 0 0 0 3.6 0l7.4-12.3a2.1 2.1 0 0 0-1.8-3.2H4.6a2.1 2.1 0 0 0-1.8 3.2Z"] },
};
