// Home's top line: one short line a day that speaks to the user as an athlete. Written for Squad Six (no
// borrowed quotes, so nothing is wrongly credited to a real person), never shaming, and short enough for
// two lines on a 375pt iPhone SE. The same line all day, a new one at local midnight.

export const DAILY_LINES = [
  "Athletes show up. That's you.",
  "Train like it's your sport.",
  "Today's work is tomorrow's strength.",
  "Your squad is counting on you.",
  "Consistency beats intensity.",
  "Earn the rest day.",
  "One more rep than last time.",
  "You don't find time. You make it.",
  "Strong is built, not given.",
  "Small wins, every day.",
  "Be the one who shows up.",
  "Your only rival is yesterday.",
  "Discipline is a skill. Practise it.",
  "Sweat now, smile later.",
  "Every session counts.",
  "Train with purpose.",
  "Hard days build athletes.",
  "Keep the promise to yourself.",
  "Effort is never wasted.",
  "Lead your squad by example.",
  "Progress, not perfection.",
  "Start. The rest follows.",
  "Athletes don't wait for motivation.",
  "Your body keeps the score.",
  "Win the morning, win the day.",
  "Built one workout at a time.",
  "Make today count.",
  "Rest is training too.",
  "You're stronger than last month.",
  "Show up for your squad.",
  "Habits make champions.",
  "Do the work nobody sees.",
  "Momentum is earned daily.",
  "Seasons are won in the last weeks.",
  "Fuel well. Train well.",
  "Finish what you start.",
  "Doubt less. Lift more.",
  "Chase the next personal best.",
  "Your pace. Your race.",
  "Be proud of the work.",
] as const;

/** Today's line, the same all day: days since 1 Jan 1970 in local time, through the list in order. */
export function dailyLine(date: Date = new Date()): string {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return DAILY_LINES[((day % DAILY_LINES.length) + DAILY_LINES.length) % DAILY_LINES.length];
}
