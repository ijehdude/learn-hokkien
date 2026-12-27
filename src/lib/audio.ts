import { useSyncExternalStore } from "react";
import { audioUrl } from "./content";
import { getState } from "./store";

// One shared element: starting a clip stops the last one, and iOS only needs unlocking once.
let el: HTMLAudioElement | null = null;
let current: string | null = null;
let finish: (() => void) | null = null;
const listeners = new Set<() => void>();

function setCurrent(key: string | null) {
  current = key;
  listeners.forEach((l) => l());
}

export function stop() {
  el?.pause();
  const done = finish;
  finish = null;
  setCurrent(null);
  done?.();
}

/** Plays a clip and resolves when it ends or is stopped. Rejects if it cannot play. */
export function playUrl(url: string, key: string): Promise<void> {
  stop();
  el ??= new Audio();
  const audio = el;
  audio.src = url;
  audio.preservesPitch = true;
  audio.playbackRate = getState().settings.slow && !url.startsWith("blob:") ? 0.7 : 1;
  setCurrent(key);
  return new Promise((resolve, reject) => {
    const settle = () => {
      if (finish === settle) finish = null;
      audio.onended = audio.onerror = null;
      if (current === key) setCurrent(null);
      resolve();
    };
    const fail = (err: unknown) => {
      if (finish !== settle) return resolve(); // replaced by another clip, not a failure
      finish = null;
      setCurrent(null);
      reject(err);
    };
    finish = settle;
    audio.onended = settle;
    audio.onerror = () => fail(new Error("The recording could not be loaded."));
    audio.play().catch(fail);
  });
}

export const play = (id: string) => playUrl(audioUrl(id), id);

/** For clips that start by themselves: the browser may block them, and that is fine. */
export const autoplay = (id: string) => void play(id).catch(() => {});

export function usePlaying(): string | null {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => current);
}
