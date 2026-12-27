// Written by design/assets/build.mjs. Don't edit: change the drawing and run it again.
type Sky = [at: number, color: string][];
type Ink = Record<string, string>;
export const prints = {
  workouts_1: { drawing: () => require("@/assets/art/prints/workouts_1.json"), small: () => require("@/assets/art/prints/workouts_1.webp"), medium: () => require("@/assets/art/prints/workouts_1-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_1-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_1-proof-light.webp") } },
  workouts_5: { drawing: () => require("@/assets/art/prints/workouts_5.json"), small: () => require("@/assets/art/prints/workouts_5.webp"), medium: () => require("@/assets/art/prints/workouts_5-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_5-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_5-proof-light.webp") } },
  workouts_10: { drawing: () => require("@/assets/art/prints/workouts_10.json"), small: () => require("@/assets/art/prints/workouts_10.webp"), medium: () => require("@/assets/art/prints/workouts_10-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_10-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_10-proof-light.webp") } },
  workouts_25: { drawing: () => require("@/assets/art/prints/workouts_25.json"), small: () => require("@/assets/art/prints/workouts_25.webp"), medium: () => require("@/assets/art/prints/workouts_25-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_25-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_25-proof-light.webp") } },
  workouts_50: { drawing: () => require("@/assets/art/prints/workouts_50.json"), small: () => require("@/assets/art/prints/workouts_50.webp"), medium: () => require("@/assets/art/prints/workouts_50-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_50-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_50-proof-light.webp") } },
  workouts_100: { drawing: () => require("@/assets/art/prints/workouts_100.json"), small: () => require("@/assets/art/prints/workouts_100.webp"), medium: () => require("@/assets/art/prints/workouts_100-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_100-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_100-proof-light.webp") } },
  workouts_250: { drawing: () => require("@/assets/art/prints/workouts_250.json"), small: () => require("@/assets/art/prints/workouts_250.webp"), medium: () => require("@/assets/art/prints/workouts_250-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_250-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_250-proof-light.webp") } },
  workouts_500: { drawing: () => require("@/assets/art/prints/workouts_500.json"), small: () => require("@/assets/art/prints/workouts_500.webp"), medium: () => require("@/assets/art/prints/workouts_500-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_500-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_500-proof-light.webp") } },
  workouts_1000: { drawing: () => require("@/assets/art/prints/workouts_1000.json"), small: () => require("@/assets/art/prints/workouts_1000.webp"), medium: () => require("@/assets/art/prints/workouts_1000-medium.webp"), proof: { dark: () => require("@/assets/art/prints/workouts_1000-proof-dark.webp"), light: () => require("@/assets/art/prints/workouts_1000-proof-light.webp") } },
  streak_4: { drawing: () => require("@/assets/art/prints/streak_4.json"), small: () => require("@/assets/art/prints/streak_4.webp"), medium: () => require("@/assets/art/prints/streak_4-medium.webp"), proof: { dark: () => require("@/assets/art/prints/streak_4-proof-dark.webp"), light: () => require("@/assets/art/prints/streak_4-proof-light.webp") } },
  streak_8: { drawing: () => require("@/assets/art/prints/streak_8.json"), small: () => require("@/assets/art/prints/streak_8.webp"), medium: () => require("@/assets/art/prints/streak_8-medium.webp"), proof: { dark: () => require("@/assets/art/prints/streak_8-proof-dark.webp"), light: () => require("@/assets/art/prints/streak_8-proof-light.webp") } },
  streak_12: { drawing: () => require("@/assets/art/prints/streak_12.json"), small: () => require("@/assets/art/prints/streak_12.webp"), medium: () => require("@/assets/art/prints/streak_12-medium.webp"), proof: { dark: () => require("@/assets/art/prints/streak_12-proof-dark.webp"), light: () => require("@/assets/art/prints/streak_12-proof-light.webp") } },
  streak_26: { drawing: () => require("@/assets/art/prints/streak_26.json"), small: () => require("@/assets/art/prints/streak_26.webp"), medium: () => require("@/assets/art/prints/streak_26-medium.webp"), proof: { dark: () => require("@/assets/art/prints/streak_26-proof-dark.webp"), light: () => require("@/assets/art/prints/streak_26-proof-light.webp") } },
  streak_52: { drawing: () => require("@/assets/art/prints/streak_52.json"), small: () => require("@/assets/art/prints/streak_52.webp"), medium: () => require("@/assets/art/prints/streak_52-medium.webp"), proof: { dark: () => require("@/assets/art/prints/streak_52-proof-dark.webp"), light: () => require("@/assets/art/prints/streak_52-proof-light.webp") } },
  streak_104: { drawing: () => require("@/assets/art/prints/streak_104.json"), small: () => require("@/assets/art/prints/streak_104.webp"), medium: () => require("@/assets/art/prints/streak_104-medium.webp"), proof: { dark: () => require("@/assets/art/prints/streak_104-proof-dark.webp"), light: () => require("@/assets/art/prints/streak_104-proof-light.webp") } },
  squad_workouts_50: { drawing: () => require("@/assets/art/prints/squad_workouts_50.json"), small: () => require("@/assets/art/prints/squad_workouts_50.webp"), medium: () => require("@/assets/art/prints/squad_workouts_50-medium.webp"), proof: { dark: () => require("@/assets/art/prints/squad_workouts_50-proof-dark.webp"), light: () => require("@/assets/art/prints/squad_workouts_50-proof-light.webp") } },
  squad_workouts_100: { drawing: () => require("@/assets/art/prints/squad_workouts_100.json"), small: () => require("@/assets/art/prints/squad_workouts_100.webp"), medium: () => require("@/assets/art/prints/squad_workouts_100-medium.webp"), proof: { dark: () => require("@/assets/art/prints/squad_workouts_100-proof-dark.webp"), light: () => require("@/assets/art/prints/squad_workouts_100-proof-light.webp") } },
  squad_workouts_250: { drawing: () => require("@/assets/art/prints/squad_workouts_250.json"), small: () => require("@/assets/art/prints/squad_workouts_250.webp"), medium: () => require("@/assets/art/prints/squad_workouts_250-medium.webp"), proof: { dark: () => require("@/assets/art/prints/squad_workouts_250-proof-dark.webp"), light: () => require("@/assets/art/prints/squad_workouts_250-proof-light.webp") } },
  squad_workouts_500: { drawing: () => require("@/assets/art/prints/squad_workouts_500.json"), small: () => require("@/assets/art/prints/squad_workouts_500.webp"), medium: () => require("@/assets/art/prints/squad_workouts_500-medium.webp"), proof: { dark: () => require("@/assets/art/prints/squad_workouts_500-proof-dark.webp"), light: () => require("@/assets/art/prints/squad_workouts_500-proof-light.webp") } },
  squad_workouts_1000: { drawing: () => require("@/assets/art/prints/squad_workouts_1000.json"), small: () => require("@/assets/art/prints/squad_workouts_1000.webp"), medium: () => require("@/assets/art/prints/squad_workouts_1000-medium.webp"), proof: { dark: () => require("@/assets/art/prints/squad_workouts_1000-proof-dark.webp"), light: () => require("@/assets/art/prints/squad_workouts_1000-proof-light.webp") } },
  athlete_of_the_month: { drawing: () => require("@/assets/art/prints/athlete_of_the_month.json"), small: () => require("@/assets/art/prints/athlete_of_the_month.webp"), medium: () => require("@/assets/art/prints/athlete_of_the_month-medium.webp"), proof: { dark: () => require("@/assets/art/prints/athlete_of_the_month-proof-dark.webp"), light: () => require("@/assets/art/prints/athlete_of_the_month-proof-light.webp") } },
  squad_of_the_month: { drawing: () => require("@/assets/art/prints/squad_of_the_month.json"), small: () => require("@/assets/art/prints/squad_of_the_month.webp"), medium: () => require("@/assets/art/prints/squad_of_the_month-medium.webp"), proof: { dark: () => require("@/assets/art/prints/squad_of_the_month-proof-dark.webp"), light: () => require("@/assets/art/prints/squad_of_the_month-proof-light.webp") } },
  most_consistent: { drawing: () => require("@/assets/art/prints/most_consistent.json"), small: () => require("@/assets/art/prints/most_consistent.webp"), medium: () => require("@/assets/art/prints/most_consistent-medium.webp"), proof: { dark: () => require("@/assets/art/prints/most_consistent-proof-dark.webp"), light: () => require("@/assets/art/prints/most_consistent-proof-light.webp") } },
  most_improved: { drawing: () => require("@/assets/art/prints/most_improved.json"), small: () => require("@/assets/art/prints/most_improved.webp"), medium: () => require("@/assets/art/prints/most_improved-medium.webp"), proof: { dark: () => require("@/assets/art/prints/most_improved-proof-dark.webp"), light: () => require("@/assets/art/prints/most_improved-proof-light.webp") } },
  most_improved_squad: { drawing: () => require("@/assets/art/prints/most_improved_squad.json"), small: () => require("@/assets/art/prints/most_improved_squad.webp"), medium: () => require("@/assets/art/prints/most_improved_squad-medium.webp"), proof: { dark: () => require("@/assets/art/prints/most_improved_squad-proof-dark.webp"), light: () => require("@/assets/art/prints/most_improved_squad-proof-light.webp") } },
  unbroken_squad: { drawing: () => require("@/assets/art/prints/unbroken_squad.json"), small: () => require("@/assets/art/prints/unbroken_squad.webp"), medium: () => require("@/assets/art/prints/unbroken_squad-medium.webp"), proof: { dark: () => require("@/assets/art/prints/unbroken_squad-proof-dark.webp"), light: () => require("@/assets/art/prints/unbroken_squad-proof-light.webp") } },
  rookie_of_the_month: { drawing: () => require("@/assets/art/prints/rookie_of_the_month.json"), small: () => require("@/assets/art/prints/rookie_of_the_month.webp"), medium: () => require("@/assets/art/prints/rookie_of_the_month-medium.webp"), proof: { dark: () => require("@/assets/art/prints/rookie_of_the_month-proof-dark.webp"), light: () => require("@/assets/art/prints/rookie_of_the_month-proof-light.webp") } },
  perfect_month: { drawing: () => require("@/assets/art/prints/perfect_month.json"), small: () => require("@/assets/art/prints/perfect_month.webp"), medium: () => require("@/assets/art/prints/perfect_month-medium.webp"), proof: { dark: () => require("@/assets/art/prints/perfect_month-proof-dark.webp"), light: () => require("@/assets/art/prints/perfect_month-proof-light.webp") } },
  founding_athlete: { drawing: () => require("@/assets/art/prints/founding_athlete.json"), small: () => require("@/assets/art/prints/founding_athlete.webp"), medium: () => require("@/assets/art/prints/founding_athlete-medium.webp"), proof: { dark: () => require("@/assets/art/prints/founding_athlete-proof-dark.webp"), light: () => require("@/assets/art/prints/founding_athlete-proof-light.webp") } },
};
export const places = {
  winter: { drawing: () => require("@/assets/art/places/winter.json"), small: () => require("@/assets/art/places/winter.webp"), medium: () => require("@/assets/art/places/winter-medium.webp") },
  spring: { drawing: () => require("@/assets/art/places/spring.json"), small: () => require("@/assets/art/places/spring.webp"), medium: () => require("@/assets/art/places/spring-medium.webp") },
  summer: { drawing: () => require("@/assets/art/places/summer.json"), small: () => require("@/assets/art/places/summer.webp"), medium: () => require("@/assets/art/places/summer-medium.webp") },
  fall: { drawing: () => require("@/assets/art/places/fall.json"), small: () => require("@/assets/art/places/fall.webp"), medium: () => require("@/assets/art/places/fall-medium.webp") },
};
export const cups = {
  city: { drawing: () => require("@/assets/art/cups/city.json"), small: { 1: () => require("@/assets/art/cups/city-1.webp"), 2: () => require("@/assets/art/cups/city-2.webp"), 3: () => require("@/assets/art/cups/city-3.webp") }, medium: { 1: () => require("@/assets/art/cups/city-1-medium.webp"), 2: () => require("@/assets/art/cups/city-2-medium.webp"), 3: () => require("@/assets/art/cups/city-3-medium.webp") } },
  "city-squad": { drawing: () => require("@/assets/art/cups/city-squad.json"), small: { 1: () => require("@/assets/art/cups/city-squad-1.webp"), 2: () => require("@/assets/art/cups/city-squad-2.webp"), 3: () => require("@/assets/art/cups/city-squad-3.webp") }, medium: { 1: () => require("@/assets/art/cups/city-squad-1-medium.webp"), 2: () => require("@/assets/art/cups/city-squad-2-medium.webp"), 3: () => require("@/assets/art/cups/city-squad-3-medium.webp") } },
  national: { drawing: () => require("@/assets/art/cups/national.json"), small: { 1: () => require("@/assets/art/cups/national-1.webp"), 2: () => require("@/assets/art/cups/national-2.webp"), 3: () => require("@/assets/art/cups/national-3.webp") }, medium: { 1: () => require("@/assets/art/cups/national-1-medium.webp"), 2: () => require("@/assets/art/cups/national-2-medium.webp"), 3: () => require("@/assets/art/cups/national-3-medium.webp") } },
  "national-squad": { drawing: () => require("@/assets/art/cups/national-squad.json"), small: { 1: () => require("@/assets/art/cups/national-squad-1.webp"), 2: () => require("@/assets/art/cups/national-squad-2.webp"), 3: () => require("@/assets/art/cups/national-squad-3.webp") }, medium: { 1: () => require("@/assets/art/cups/national-squad-1-medium.webp"), 2: () => require("@/assets/art/cups/national-squad-2-medium.webp"), 3: () => require("@/assets/art/cups/national-squad-3-medium.webp") } },
};
export const medals = {
  bronze: { drawing: () => require("@/assets/art/medals/bronze.json"), small: () => require("@/assets/art/medals/bronze.webp"), proof: { dark: () => require("@/assets/art/medals/bronze-proof-dark.webp"), light: () => require("@/assets/art/medals/bronze-proof-light.webp") } },
  silver: { drawing: () => require("@/assets/art/medals/silver.json"), small: () => require("@/assets/art/medals/silver.webp"), proof: { dark: () => require("@/assets/art/medals/silver-proof-dark.webp"), light: () => require("@/assets/art/medals/silver-proof-light.webp") } },
  gold: { drawing: () => require("@/assets/art/medals/gold.json"), small: () => require("@/assets/art/medals/gold.webp"), proof: { dark: () => require("@/assets/art/medals/gold-proof-dark.webp"), light: () => require("@/assets/art/medals/gold-proof-light.webp") } },
};
export const emblems = {
  summit: { drawing: () => require("@/assets/art/emblems/summit.json"), small: { frost: () => require("@/assets/art/emblems/summit-frost.webp"), dusk: () => require("@/assets/art/emblems/summit-dusk.webp"), meadow: () => require("@/assets/art/emblems/summit-meadow.webp"), ember: () => require("@/assets/art/emblems/summit-ember.webp"), night: () => require("@/assets/art/emblems/summit-night.webp"), mint: () => require("@/assets/art/emblems/summit-mint.webp"), coast: () => require("@/assets/art/emblems/summit-coast.webp"), gold: () => require("@/assets/art/emblems/summit-gold.webp") } },
  river: { drawing: () => require("@/assets/art/emblems/river.json"), small: { frost: () => require("@/assets/art/emblems/river-frost.webp"), dusk: () => require("@/assets/art/emblems/river-dusk.webp"), meadow: () => require("@/assets/art/emblems/river-meadow.webp"), ember: () => require("@/assets/art/emblems/river-ember.webp"), night: () => require("@/assets/art/emblems/river-night.webp"), mint: () => require("@/assets/art/emblems/river-mint.webp"), coast: () => require("@/assets/art/emblems/river-coast.webp"), gold: () => require("@/assets/art/emblems/river-gold.webp") } },
  fir: { drawing: () => require("@/assets/art/emblems/fir.json"), small: { frost: () => require("@/assets/art/emblems/fir-frost.webp"), dusk: () => require("@/assets/art/emblems/fir-dusk.webp"), meadow: () => require("@/assets/art/emblems/fir-meadow.webp"), ember: () => require("@/assets/art/emblems/fir-ember.webp"), night: () => require("@/assets/art/emblems/fir-night.webp"), mint: () => require("@/assets/art/emblems/fir-mint.webp"), coast: () => require("@/assets/art/emblems/fir-coast.webp"), gold: () => require("@/assets/art/emblems/fir-gold.webp") } },
  lantern: { drawing: () => require("@/assets/art/emblems/lantern.json"), small: { frost: () => require("@/assets/art/emblems/lantern-frost.webp"), dusk: () => require("@/assets/art/emblems/lantern-dusk.webp"), meadow: () => require("@/assets/art/emblems/lantern-meadow.webp"), ember: () => require("@/assets/art/emblems/lantern-ember.webp"), night: () => require("@/assets/art/emblems/lantern-night.webp"), mint: () => require("@/assets/art/emblems/lantern-mint.webp"), coast: () => require("@/assets/art/emblems/lantern-coast.webp"), gold: () => require("@/assets/art/emblems/lantern-gold.webp") } },
  geese: { drawing: () => require("@/assets/art/emblems/geese.json"), small: { frost: () => require("@/assets/art/emblems/geese-frost.webp"), dusk: () => require("@/assets/art/emblems/geese-dusk.webp"), meadow: () => require("@/assets/art/emblems/geese-meadow.webp"), ember: () => require("@/assets/art/emblems/geese-ember.webp"), night: () => require("@/assets/art/emblems/geese-night.webp"), mint: () => require("@/assets/art/emblems/geese-mint.webp"), coast: () => require("@/assets/art/emblems/geese-coast.webp"), gold: () => require("@/assets/art/emblems/geese-gold.webp") } },
  wave: { drawing: () => require("@/assets/art/emblems/wave.json"), small: { frost: () => require("@/assets/art/emblems/wave-frost.webp"), dusk: () => require("@/assets/art/emblems/wave-dusk.webp"), meadow: () => require("@/assets/art/emblems/wave-meadow.webp"), ember: () => require("@/assets/art/emblems/wave-ember.webp"), night: () => require("@/assets/art/emblems/wave-night.webp"), mint: () => require("@/assets/art/emblems/wave-mint.webp"), coast: () => require("@/assets/art/emblems/wave-coast.webp"), gold: () => require("@/assets/art/emblems/wave-gold.webp") } },
  moon: { drawing: () => require("@/assets/art/emblems/moon.json"), small: { frost: () => require("@/assets/art/emblems/moon-frost.webp"), dusk: () => require("@/assets/art/emblems/moon-dusk.webp"), meadow: () => require("@/assets/art/emblems/moon-meadow.webp"), ember: () => require("@/assets/art/emblems/moon-ember.webp"), night: () => require("@/assets/art/emblems/moon-night.webp"), mint: () => require("@/assets/art/emblems/moon-mint.webp"), coast: () => require("@/assets/art/emblems/moon-coast.webp"), gold: () => require("@/assets/art/emblems/moon-gold.webp") } },
  sun: { drawing: () => require("@/assets/art/emblems/sun.json"), small: { frost: () => require("@/assets/art/emblems/sun-frost.webp"), dusk: () => require("@/assets/art/emblems/sun-dusk.webp"), meadow: () => require("@/assets/art/emblems/sun-meadow.webp"), ember: () => require("@/assets/art/emblems/sun-ember.webp"), night: () => require("@/assets/art/emblems/sun-night.webp"), mint: () => require("@/assets/art/emblems/sun-mint.webp"), coast: () => require("@/assets/art/emblems/sun-coast.webp"), gold: () => require("@/assets/art/emblems/sun-gold.webp") } },
  cairn: { drawing: () => require("@/assets/art/emblems/cairn.json"), small: { frost: () => require("@/assets/art/emblems/cairn-frost.webp"), dusk: () => require("@/assets/art/emblems/cairn-dusk.webp"), meadow: () => require("@/assets/art/emblems/cairn-meadow.webp"), ember: () => require("@/assets/art/emblems/cairn-ember.webp"), night: () => require("@/assets/art/emblems/cairn-night.webp"), mint: () => require("@/assets/art/emblems/cairn-mint.webp"), coast: () => require("@/assets/art/emblems/cairn-coast.webp"), gold: () => require("@/assets/art/emblems/cairn-gold.webp") } },
  paddles: { drawing: () => require("@/assets/art/emblems/paddles.json"), small: { frost: () => require("@/assets/art/emblems/paddles-frost.webp"), dusk: () => require("@/assets/art/emblems/paddles-dusk.webp"), meadow: () => require("@/assets/art/emblems/paddles-meadow.webp"), ember: () => require("@/assets/art/emblems/paddles-ember.webp"), night: () => require("@/assets/art/emblems/paddles-night.webp"), mint: () => require("@/assets/art/emblems/paddles-mint.webp"), coast: () => require("@/assets/art/emblems/paddles-coast.webp"), gold: () => require("@/assets/art/emblems/paddles-gold.webp") } },
  lighthouse: { drawing: () => require("@/assets/art/emblems/lighthouse.json"), small: { frost: () => require("@/assets/art/emblems/lighthouse-frost.webp"), dusk: () => require("@/assets/art/emblems/lighthouse-dusk.webp"), meadow: () => require("@/assets/art/emblems/lighthouse-meadow.webp"), ember: () => require("@/assets/art/emblems/lighthouse-ember.webp"), night: () => require("@/assets/art/emblems/lighthouse-night.webp"), mint: () => require("@/assets/art/emblems/lighthouse-mint.webp"), coast: () => require("@/assets/art/emblems/lighthouse-coast.webp"), gold: () => require("@/assets/art/emblems/lighthouse-gold.webp") } },
  fire: { drawing: () => require("@/assets/art/emblems/fire.json"), small: { frost: () => require("@/assets/art/emblems/fire-frost.webp"), dusk: () => require("@/assets/art/emblems/fire-dusk.webp"), meadow: () => require("@/assets/art/emblems/fire-meadow.webp"), ember: () => require("@/assets/art/emblems/fire-ember.webp"), night: () => require("@/assets/art/emblems/fire-night.webp"), mint: () => require("@/assets/art/emblems/fire-mint.webp"), coast: () => require("@/assets/art/emblems/fire-coast.webp"), gold: () => require("@/assets/art/emblems/fire-gold.webp") } },
};
export const scenes = {
  no_squad: { drawing: () => require("@/assets/art/scenes/no_squad.json") },
  no_posts: { drawing: () => require("@/assets/art/scenes/no_posts.json") },
  no_workouts: { drawing: () => require("@/assets/art/scenes/no_workouts.json") },
  no_messages: { drawing: () => require("@/assets/art/scenes/no_messages.json") },
  no_standings: { drawing: () => require("@/assets/art/scenes/no_standings.json") },
  no_commitments: { drawing: () => require("@/assets/art/scenes/no_commitments.json") },
};
export const loader = {
  ridge: { drawing: () => require("@/assets/art/loader/ridge.json") },
};
export const workout = {
  mountain_1: { drawing: () => require("@/assets/art/workout/mountain_1.json") },
  mountain_2: { drawing: () => require("@/assets/art/workout/mountain_2.json") },
  mountain_3: { drawing: () => require("@/assets/art/workout/mountain_3.json") },
  mountain_4: { drawing: () => require("@/assets/art/workout/mountain_4.json") },
  mountain_5: { drawing: () => require("@/assets/art/workout/mountain_5.json") },
  mountain_6: { drawing: () => require("@/assets/art/workout/mountain_6.json") },
  mountain_7: { drawing: () => require("@/assets/art/workout/mountain_7.json") },
  mountain_8: { drawing: () => require("@/assets/art/workout/mountain_8.json") },
  ground: { drawing: () => require("@/assets/art/workout/ground.json") },
  hills: { drawing: () => require("@/assets/art/workout/hills.json") },
  stars: { drawing: () => require("@/assets/art/workout/stars.json") },
  cloud: { drawing: () => require("@/assets/art/workout/cloud.json") },
};
export const lanterns = {
  stars: { drawing: () => require("@/assets/art/lanterns/stars.json") },
  range: { drawing: () => require("@/assets/art/lanterns/range.json") },
  woods: { drawing: () => require("@/assets/art/lanterns/woods.json") },
  water: { drawing: () => require("@/assets/art/lanterns/water.json") },
  bank: { drawing: () => require("@/assets/art/lanterns/bank.json") },
  lantern: { drawing: () => require("@/assets/art/lanterns/lantern.json") },
  hook: { drawing: () => require("@/assets/art/lanterns/hook.json") },
  sign: { drawing: () => require("@/assets/art/lanterns/sign.json") },
  shine: { drawing: () => require("@/assets/art/lanterns/shine.json") },
};
export const summit = {
  winter: { drawing: () => require("@/assets/art/summit/winter.json") },
  spring: { drawing: () => require("@/assets/art/summit/spring.json") },
  summer: { drawing: () => require("@/assets/art/summit/summer.json") },
  fall: { drawing: () => require("@/assets/art/summit/fall.json") },
  left: { drawing: () => require("@/assets/art/summit/left.json") },
  middle: { drawing: () => require("@/assets/art/summit/middle.json") },
  right: { drawing: () => require("@/assets/art/summit/right.json") },
  stand: { drawing: () => require("@/assets/art/summit/stand.json") },
  mantel: { drawing: () => require("@/assets/art/summit/mantel.json") },
  streaks: { drawing: () => require("@/assets/art/summit/streaks.json") },
  stars: { drawing: () => require("@/assets/art/summit/stars.json") },
  face: { drawing: () => require("@/assets/art/summit/face.json") },
};
export const season = {
  winter: { drawing: () => require("@/assets/art/season/winter.json") },
  spring: { drawing: () => require("@/assets/art/season/spring.json") },
  summer: { drawing: () => require("@/assets/art/season/summer.json") },
  fall: { drawing: () => require("@/assets/art/season/fall.json") },
  winter_sky: { drawing: () => require("@/assets/art/season/winter_sky.json") },
  spring_sky: { drawing: () => require("@/assets/art/season/spring_sky.json") },
  summer_sky: { drawing: () => require("@/assets/art/season/summer_sky.json") },
  fall_sky: { drawing: () => require("@/assets/art/season/fall_sky.json") },
  streaks: { drawing: () => require("@/assets/art/season/streaks.json") },
};
/** What a first proof is printed in on dark and on light paper: its dark ink and its light one. The ready-made ones are in them. */
export const proofInks: Record<"dark" | "light", readonly [string, string]> = { dark: ["#192F45", "#AFC1D1"], light: ["#898582", "#FFFFFF"] };
/** What a cup's tones are in gold (1), silver (2) and bronze (3). */
export const metals: Record<1 | 2 | 3, Record<string, string>> = {
  1: { glint: "#FFF7DC", top: "#FFE08A", mid: "#F2B33C", deep: "#B8741F", line: "#7A4513" },
  2: { glint: "#FFFFFF", top: "#E6EEF4", mid: "#A9BCCB", deep: "#6C8296", line: "#3E5268" },
  3: { glint: "#FFE9D2", top: "#F2B584", mid: "#CF7D48", deep: "#8E4A2A", line: "#5A2B1B" },
};
/** And before anybody has won it. */
export const unlit: Ink = { glint: "#4A6480", top: "#2B435C", mid: "#1D3349", deep: "#12263A", line: "#0A1828" };
/** What an emblem's tones are in each color set. */
export const emblemSets: Record<string, Record<string, string>> = {
  frost: { rim: "#9ADFFA", sky: "#14406B", air: "#4C93BE", disc: "#FF6A32", lit: "#FCE9D2", mid: "#3E86B8", shade: "#1F5788", dark: "#0A1E38" },
  dusk: { rim: "#FFC48B", sky: "#5B3478", air: "#A266A0", disc: "#FFB86B", lit: "#FFE3C8", mid: "#A85A92", shade: "#74407F", dark: "#26123A" },
  meadow: { rim: "#BBEF98", sky: "#2F8E9C", air: "#8FD6CF", disc: "#FFD25E", lit: "#EAF7C8", mid: "#5DAE58", shade: "#2F7D4B", dark: "#0F3A32" },
  ember: { rim: "#FFC477", sky: "#D9582E", air: "#F79A55", disc: "#FFCB5E", lit: "#FFEFCF", mid: "#A83A31", shade: "#7E2A2F", dark: "#33101C" },
  night: { rim: "#C3CEF5", sky: "#1B2660", air: "#5468B4", disc: "#F9ECC8", lit: "#C6D3F7", mid: "#4A5DA8", shade: "#2F3D80", dark: "#0A1030" },
  mint: { rim: "#3BE9C9", sky: "#0D5662", air: "#3FB6A2", disc: "#FFF4DC", lit: "#D6FBEF", mid: "#23977F", shade: "#136C66", dark: "#052B33" },
  coast: { rim: "#FFC9A0", sky: "#2E8BB0", air: "#9AD8E6", disc: "#FF7C5C", lit: "#FFF0DA", mid: "#D98A4C", shade: "#A85C3A", dark: "#123450" },
  gold: { rim: "#F5CD77", sky: "#7A2E3E", air: "#C4614A", disc: "#FFC93C", lit: "#FFE7B4", mid: "#CF6A34", shade: "#98402F", dark: "#2E0F22" },
};
/** A workout's picture before sunrise, and in each season's light: its sun, its sky from top to bottom, and its inks. */
export const daylight: Record<"night" | "winter" | "spring" | "summer" | "fall", { sun: string; sky: Sky; ink: Ink }> = {
  night: {
    sun: "#F8ECCB",
    sky: [[0, "#071421"], [0.5, "#0E2547"], [1, "#24406F"]],
    ink: { lit: "#40659A", gold: "#4B72A6", half: "#24477A", rock: "#12284E", shade: "#1B3865", ice: "#305A8E", deep: "#102447", hills: "#1A3560", stars: "#CFE3F4", ground: "#071421" },
  },
  winter: {
    sun: "#FF6A32",
    sky: [[0, "#123A66"], [0.56, "#35799F"], [0.88, "#F7C08E"]],
    ink: { lit: "#FCE9D2", gold: "#FFC58C", half: "#4C93BE", rock: "#1B4170", shade: "#2B66A1", ice: "#8FD5E5", deep: "#153862", cool: "#7CC3D8", warm: "#FFC08A" },
  },
  spring: {
    sun: "#FFB23F",
    sky: [[0, "#2A4A7E"], [0.56, "#6B7AA2"], [0.88, "#F8B48A"]],
    ink: { lit: "#FFF6E3", gold: "#FFDFA6", half: "#5EA6C8", rock: "#2A5B8C", shade: "#3A7DB3", ice: "#A9E2EA", deep: "#22527F", cool: "#F79A6E", warm: "#FFC79A" },
  },
  summer: {
    sun: "#FF5F45",
    sky: [[0, "#2B2C66"], [0.5, "#A0557E"], [0.75, "#F77F52"], [0.92, "#FFCB7D"]],
    ink: { lit: "#FFE0B0", gold: "#FFC070", half: "#C9695A", rock: "#5B2F55", shade: "#7E4468", ice: "#D08A84", deep: "#47264C", cool: "#FF9A62", warm: "#FFCB92" },
  },
  fall: {
    sun: "#FFC02E",
    sky: [[0, "#1C2A62"], [0.42, "#5C3F82"], [0.68, "#D9545A"], [0.85, "#FFA45C"]],
    ink: { lit: "#FFD0A0", gold: "#FFB060", half: "#A85A78", rock: "#43285C", shade: "#61397A", ice: "#B4789C", deep: "#352050", cool: "#E8694F", warm: "#FFA76B" },
  },
};
/** The lake under a squad's lanterns in each season, by night and when the sun comes up. The night's inks have the lamps that aren't lit. */
export const lakes: Record<"winter" | "spring" | "summer" | "fall", { night: { sky: Sky; ink: Ink }; dawn: { sun: string; sky: Sky; ink: Ink } }> = {
  winter: {
    night: {
      sky: [[0, "#071421"], [0.4, "#0D2347"], [0.72, "#1D3F74"]],
      ink: { lit: "#557DB2", gold: "#6B93C6", half: "#2A5088", ice: "#3A659C", shade: "#1B3A68", deep: "#132C54", rock: "#15305A", hill: "#1A3661", wood: "#0C1F3D", water: "#16325C", wave: "#24497C", gleam: "#3A659C", star: "#CFE3F4", cord: "#93A7C0", paper: "#4F70AB", side: "#37558F", rib: "#2A477F", cap: "#0A182C", flame: "#4F70AB", ground: "#071421", board: "#3BE9C9", edge: "#1C9F8C" },
    },
    dawn: {
      sun: "#FF6A32",
      sky: [[0, "#123A66"], [0.56, "#35799F"], [0.88, "#F7C08E"]],
      ink: { lit: "#FCE9D2", gold: "#FFC58C", half: "#4C93BE", rock: "#1B4170", shade: "#2B66A1", ice: "#8FD5E5", deep: "#153862", hill: "#24568A", wood: "#0F2E52", water: "#3E86AE", wave: "#5FA9C9", gleam: "#F9B98A", ground: "#071421" },
    },
  },
  spring: {
    night: {
      sky: [[0, "#071421"], [0.4, "#0E2A45"], [0.72, "#1F5168"]],
      ink: { lit: "#5E97A6", gold: "#79B0B8", half: "#2F6678", ice: "#417F90", shade: "#1C4A5E", deep: "#143B4E", rock: "#184255", hill: "#184A55", wood: "#0B2A35", water: "#17414F", wave: "#256071", gleam: "#438696", star: "#D6EFE9", cord: "#8FB3B5", paper: "#4E8894", side: "#356C7A", rib: "#265663", cap: "#081D26", flame: "#4E8894", ground: "#071421", board: "#3BE9C9", edge: "#1C9F8C" },
    },
    dawn: {
      sun: "#FFB23F",
      sky: [[0, "#2A4A7E"], [0.56, "#6B7AA2"], [0.88, "#F8B48A"]],
      ink: { lit: "#FFF6E3", gold: "#FFDFA6", half: "#5EA6C8", rock: "#2A5B8C", shade: "#3A7DB3", ice: "#A9E2EA", deep: "#22527F", hill: "#3E5F86", wood: "#1A3552", water: "#6F87A8", wave: "#93A6BC", gleam: "#FFC79A", ground: "#071421" },
    },
  },
  summer: {
    night: {
      sky: [[0, "#0A1428"], [0.4, "#1F2555"], [0.72, "#57407E"]],
      ink: { lit: "#8A7BC0", gold: "#A892CC", half: "#554B95", ice: "#6B5EA9", shade: "#393674", deep: "#2B2A61", rock: "#322F69", hill: "#2D2C62", wood: "#17193F", water: "#2C2C63", wave: "#474286", gleam: "#7567AE", star: "#EFE3F4", cord: "#A79DCB", paper: "#7568B2", side: "#574B93", rib: "#463C7E", cap: "#121230", flame: "#7568B2", ground: "#071421", board: "#3BE9C9", edge: "#1C9F8C" },
    },
    dawn: {
      sun: "#FF5F45",
      sky: [[0, "#2B2C66"], [0.5, "#A0557E"], [0.75, "#F77F52"], [0.92, "#FFCB7D"]],
      ink: { lit: "#FFE0B0", gold: "#FFC070", half: "#C9695A", rock: "#5B2F55", shade: "#7E4468", ice: "#D08A84", deep: "#47264C", hill: "#6E3F69", wood: "#38234A", water: "#B8607A", wave: "#D98374", gleam: "#FFCB92", ground: "#071421" },
    },
  },
  fall: {
    night: {
      sky: [[0, "#0A1322"], [0.4, "#26234A"], [0.72, "#5E3F5E"]],
      ink: { lit: "#A47A8B", gold: "#C08F8C", half: "#664863", ice: "#7F5B74", shade: "#46334F", deep: "#372942", rock: "#3F2E49", hill: "#3A2A44", wood: "#1D1A30", water: "#352B47", wave: "#523C5A", gleam: "#8A6276", star: "#F4E6DD", cord: "#BFA0A6", paper: "#8B667C", side: "#6C4C63", rib: "#583C53", cap: "#17131F", flame: "#8B667C", ground: "#071421", board: "#3BE9C9", edge: "#1C9F8C" },
    },
    dawn: {
      sun: "#FFC02E",
      sky: [[0, "#1C2A62"], [0.42, "#5C3F82"], [0.68, "#D9545A"], [0.85, "#FFA45C"]],
      ink: { lit: "#FFD0A0", gold: "#FFB060", half: "#A85A78", rock: "#43285C", shade: "#61397A", ice: "#B4789C", deep: "#352050", hill: "#6B3C4C", wood: "#35202F", water: "#B26A4E", wave: "#D28E5C", gleam: "#FFD79A", ground: "#071421" },
    },
  },
};
/** A lantern that is lit, and what it puts on the water. */
export const lamp: Ink = { paper: "#FFC25C", side: "#FF9A3D", flame: "#FFF1C9", rib: "#F0812E", cap: "#241820", shine: "#FFB65A" };
/** The summit in each season by day and by night. The places are drawn in the colors of their day; the night has another ink for each of them. */
export const summits: Record<"winter" | "spring" | "summer" | "fall", { day: { sun: string; sky: Sky; ink: Ink }; night: { sky: Sky; ink: Ink } }> = {
  winter: {
    day: {
      sun: "#FF4F1E",
      sky: [[0, "#071421"], [0.36, "#0A1F42"], [0.66, "#0F3E68"], [0.92, "#2B7A97"]],
      ink: { warm: "#FFC08A", glow: "#F58A4B", rock: "#071421", rim: "#FCE9D2", lit: "#4C93BE", half: "#2F6C9C", deep: "#1C4A73" },
    },
    night: {
      sky: [[0, "#071421"], [0.42, "#0A1534"], [0.72, "#1B2F66"], [0.95, "#3F5D98"]],
      ink: { "#2B66A1": "#2C4367", "#FCE9D2": "#8EACD0", "#FFC58C": "#7E94B4", "#4C93BE": "#425E82", "#1B4170": "#1D2F50", "#8FD5E5": "#6B8DB2", "#153862": "#192A4B", "#1C4A73": "#1F3354", star: "#DCE8F4", warm: "#3A5074", glow: "#2A3D5F", rock: "#071421", rim: "#8BB0DD", lit: "#506A91", half: "#324769", deep: "#1E2E4F" },
    },
  },
  spring: {
    day: {
      sun: "#FFB23F",
      sky: [[0, "#071421"], [0.38, "#14284F"], [0.65, "#4A5F86"], [0.87, "#F5A878"]],
      ink: { warm: "#FFC79A", glow: "#F79A6E", rock: "#071421", rim: "#C5E07A", lit: "#6DB45F", half: "#3C8C63", deep: "#1F5E4B" },
    },
    night: {
      sky: [[0, "#071421"], [0.42, "#0A2138"], [0.72, "#17505F"], [0.95, "#3F8F8E"]],
      ink: { "#3A7DB3": "#2E596A", "#FFF6E3": "#80BDBE", "#FFDFA6": "#76ACAA", "#5EA6C8": "#417380", "#2A5B8C": "#214657", "#A9E2EA": "#65A1A7", "#22527F": "#1D4052", "#4FA25A": "#37676A", "#7CC26A": "#4B7F7E", "#8CCB6B": "#518784", "#C5E07A": "#669D99", "#3B8C57": "#2D5A60", "#6DB45F": "#437575", "#1F5E4B": "#1C424D", "#5A3A3C": "#213B49", "#FFB9AE": "#6B9A9E", "#E0605E": "#48646D", star: "#DCE8F4", warm: "#305A67", glow: "#224755", rock: "#071421", rim: "#74BABD", lit: "#42747E", half: "#29515E", deep: "#173848" },
    },
  },
  summer: {
    day: {
      sun: "#FF5F45",
      sky: [[0, "#071421"], [0.4, "#16285A"], [0.63, "#8A4C78"], [0.79, "#F77F52"], [0.86, "#FFCB7D"]],
      ink: { warm: "#FFCB92", glow: "#FF9A62", rock: "#071421", rim: "#FFB46A", lit: "#E08A4C", half: "#B85C36", deep: "#7E3A34" },
    },
    night: {
      sky: [[0, "#071421"], [0.42, "#131A48"], [0.72, "#3A3286"], [0.95, "#7C66B8"]],
      ink: { "#1F7F9C": "#394073", "#7FD6D6": "#7172AC", "#FFD08A": "#8D7FB5", "#D9783F": "#615281", "#8A3F36": "#3C3260", "#FFB46A": "#8171A5", "#1D3B40": "#232551", "#C96A3A": "#584A78", "#F3FBF7": "#A196D7", star: "#DCE8F4", warm: "#46417A", glow: "#353267", rock: "#071421", rim: "#998CD6", lit: "#5C5693", half: "#3D3A71", deep: "#282759" },
    },
  },
  fall: {
    day: {
      sun: "#FFC02E",
      sky: [[0, "#071421"], [0.36, "#111C4A"], [0.6, "#4C3472"], [0.8, "#D9545A"], [0.92, "#FFA45C"]],
      ink: { warm: "#FFA76B", glow: "#E8694F", rock: "#071421", rim: "#FFD06B", lit: "#D9582F", half: "#8A3340", deep: "#571F3C" },
    },
    night: {
      sky: [[0, "#071421"], [0.42, "#1A183E"], [0.72, "#4C2F62"], [0.95, "#96608A"]],
      ink: { "#6A549A": "#523C5F", "#D9C3E6": "#A57D99", "#F0D9DE": "#B68AA2", "#8D74B4": "#6A4E6F", "#4A3A7C": "#3F2D50", "#A28CC6": "#7A5B7C", "#A8323A": "#513350", "#F2A233": "#906877", "#FFD06B": "#AD818F", "#F3DCC0": "#B58A9F", "#D9502F": "#68445C", "#F58A4B": "#896074", "#8A2B3A": "#472D4B", "#3B1A2E": "#2D1E3D", "#E23B2E": "#633D58", "#F07A2C": "#7F576A", star: "#DCE8F4", warm: "#5D4463", glow: "#483454", rock: "#071421", rim: "#C591AC", lit: "#7A5976", half: "#533C5B", deep: "#382849" },
    },
  },
};
/** A whole season as a place: its sun, its sky from the top down to the feet of its mountains, and what a picture of it stands on. The mountains have the inks of its daylight. */
export const seasons: Record<"winter" | "spring" | "summer" | "fall", { sun: string; sky: Sky; ground: string }> = {
  winter: { sun: "#FF4F1E", sky: [[0, "#0A1F42"], [0.5, "#0F3E68"], [1, "#3B8CA6"]], ground: "#0D2744" },
  spring: { sun: "#FFB23F", sky: [[0, "#14284F"], [0.52, "#4A5F86"], [1, "#F5A878"]], ground: "#123F35" },
  summer: { sun: "#FF5F45", sky: [[0, "#16285A"], [0.46, "#8A4C78"], [0.84, "#F77F52"], [1, "#FFCB7D"]], ground: "#10304C" },
  fall: { sun: "#FFC02E", sky: [[0, "#111C4A"], [0.46, "#4C3472"], [0.82, "#D9545A"], [1, "#FFA45C"]], ground: "#2B1838" },
};
/** The moon over a month, and what gives it a face. */
export const moon = { disc: "#F8ECCB", mark: "#E4D09C" };
