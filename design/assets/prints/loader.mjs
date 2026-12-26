// The loader: a ridge over still water. The app moves its sun behind it (components/loading.tsx), so the sun isn't drawn
// here. In tones, because it stands on the page itself, in light and in dark.
import { cut, poly } from "../kit/ink.mjs";

export const loader = {
  ridge: () => ({
    name: "ridge",
    w: 72,
    h: 44,
    sky: { stops: [] },
    art: [
      ["shade", poly([[3, 34], [9, 27.5], [12, 28.4], [19, 19], [22, 21.6], [25, 20.8], [30, 27], [34, 21.5], [36, 22.4], [45, 9], [48.4, 13], [51, 12.6], [57, 21.4], [60, 21], [69, 34]])],
      ["lit", [
        poly([[19, 19], [22, 21.6], [25, 20.8], [30, 27], [35, 34], [27, 34], [24.6, 29.6], [25, 27], [21.6, 26.4], [21.4, 23]]),
        poly([[45, 9], [36, 22.4], [34, 21.5], [30, 27], [35, 34], [45.6, 34], [47.4, 29.4], [44, 26.8], [46.4, 22], [43.4, 19], [45.6, 14.6]]),
      ].join("")],
      ["shade", [cut(30, 26.6, 32.6, 34.4, 0.9), cut(8, 37.4, 46, 37.4, 1), cut(50, 37.6, 64, 37.6, 0.9), cut(22, 41, 58, 41, 0.9)].join("")],
    ],
  }),
};
