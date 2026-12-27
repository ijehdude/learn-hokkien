import { useSyncExternalStore } from "react";
import { type Card, type Grade, grade } from "./srs";

export interface Settings { han: boolean; roman: "marks" | "numbers"; contours: boolean; slow: boolean }
export interface State {
  v: 1;
  cards: Record<string, Card>;
  talked: Record<string, number>; // dialogue id → times finished
  toneScore: Record<string, { right: number; total: number }>;
  streak: { count: number; last: string };
  lastUnit?: string;
  settings: Settings;
}

const KEY = "learn-hokkien";
const fresh = (): State => ({
  v: 1, cards: {}, talked: {}, toneScore: {}, streak: { count: 0, last: "" },
  settings: { han: true, roman: "marks", contours: true, slow: false },
});

function load(): State {
  const base = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.v !== 1) return base;
    return { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
  } catch {
    return base;
  }
}

let state = load();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing or a full disk: carry on, progress just won't outlive the tab.
  }
  listeners.forEach((l) => l());
}

export const getState = () => state;
export function useStore<T>(pick: (s: State) => T): T {
  const s = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), getState);
  return pick(s);
}

// Another tab saved something: take its version so neither overwrites the other.
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    state = load();
    listeners.forEach((l) => l());
  });

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function nextStreak(s: State["streak"], today: Date): State["streak"] {
  const key = dayKey(today);
  if (s.last === key) return s;
  const yesterday = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
  return { count: s.last === yesterday ? s.count + 1 : 1, last: key };
}

/** The streak to show: it lapses once a whole day has been missed. */
export function liveStreak(s: State["streak"], today: Date): number {
  const yesterday = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1));
  return s.last === dayKey(today) || s.last === yesterday ? s.count : 0;
}

const active = (s: State): State => ({ ...s, streak: nextStreak(s.streak, new Date()) });

export function gradeCard(id: string, g: Grade) {
  set(active({ ...state, cards: { ...state.cards, [id]: grade(state.cards[id], g, Date.now()) } }));
}
export function finishDialogue(id: string) {
  set(active({ ...state, talked: { ...state.talked, [id]: (state.talked[id] ?? 0) + 1 } }));
}
export function scoreTone(n: number, right: boolean) {
  const old = state.toneScore[n] ?? { right: 0, total: 0 };
  set(active({ ...state, toneScore: { ...state.toneScore, [n]: { right: old.right + (right ? 1 : 0), total: old.total + 1 } } }));
}
export function openUnit(id: string) {
  if (state.lastUnit !== id) set({ ...state, lastUnit: id });
}
export function changeSettings(patch: Partial<Settings>) {
  set({ ...state, settings: { ...state.settings, ...patch } });
}
export function resetProgress() {
  set({ ...fresh(), settings: state.settings });
}
