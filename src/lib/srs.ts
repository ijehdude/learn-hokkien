/** Spaced repetition: each success moves a card up a box, each miss sends it back. */

export interface Card { box: number; due: number; seen: number; missed: number }
export type Grade = "again" | "good" | "easy";

const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;
/** Wait after landing in each box. Box 0 is "just got it wrong". */
export const WAITS = [10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 90 * DAY];
/** From here on a card counts as known. */
export const KNOWN_BOX = 3;

export function grade(card: Card | undefined, g: Grade, now: number): Card {
  const c = card ?? { box: 0, due: now, seen: 0, missed: 0 };
  // Repeating a card before it's due proves little, so it stays put. Missed cards can always recover.
  if (g !== "again" && c.box > 0 && !isDue(c, now)) return { ...c, seen: c.seen + 1 };
  const box = g === "again" ? 0 : Math.min(c.box + (g === "easy" ? 2 : 1), WAITS.length - 1);
  return { box, due: now + WAITS[box], seen: c.seen + 1, missed: c.missed + (g === "again" ? 1 : 0) };
}

export const isDue = (c: Card, now: number) => c.due <= now;

export function describeWait(ms: number): string {
  if (ms < DAY) {
    const mins = Math.max(1, Math.round(ms / MINUTE));
    return mins < 60 ? `${mins} min` : `${Math.round(mins / 60)} h`;
  }
  const days = Math.round(ms / DAY);
  return days === 1 ? "1 day" : `${days} days`;
}
