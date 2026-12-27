import { type Item, type Unit, cardsOf, hasAudio, itemById, units } from "./content";
import { type Card, isDue } from "./srs";

export type Exercise =
  | { kind: "meet"; item: Item }
  | { kind: "meaning"; item: Item; options: Item[] } // Hokkien → English
  | { kind: "listen"; item: Item; options: Item[] } // sound → Hokkien
  | { kind: "recall"; item: Item; options: Item[] } // English → Hokkien
  | { kind: "build"; item: Item; tiles: string[] } // put the sentence in order
  | { kind: "speak"; item: Item };

export function shuffle<T>(list: readonly T[], rnd = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Words of a sentence without punctuation, so tiles give nothing away. */
export function tilesOf(tl: string): string[] {
  const words = tl.split(/\s+/).map((w) => w.replace(/[.,?!;:"“”‘’…]/g, "")).filter(Boolean);
  return words.map((w, i) => (i ? w : w[0].toLowerCase() + w.slice(1))); // a capital would mark the first word
}

/** Three wrong answers that differ in both meaning and sound, from this unit first. */
export function optionsFor(item: Item, unit: Unit, rnd = Math.random, playable = false): Item[] {
  const near = cardsOf(unit);
  const isWord = unit.words.length > 0;
  const far = units.filter((u) => u.id !== unit.id && u.words.length > 0 === isWord).flatMap(cardsOf);
  const picked: Item[] = [item];
  for (const c of [...shuffle(near, rnd), ...shuffle(far, rnd)]) {
    if (picked.length === 4) break;
    if (playable && !hasAudio(c)) continue;
    if (picked.some((p) => p.en === c.en || p.t === c.t || p.h === c.h)) continue;
    picked.push(c);
  }
  return shuffle(picked, rnd);
}

/** Cards ready for review, longest overdue first. Skips cards for items no longer in the lessons. */
export const dueItems = (cards: Record<string, Card>, now = Date.now()): Item[] =>
  Object.entries(cards).filter(([id, c]) => itemById.has(id) && isDue(c, now))
    .sort((a, b) => a[1].due - b[1].due).map(([id]) => itemById.get(id)!);

const NEW_PER_SESSION = 5;

export function buildSession(unit: Unit, cards: Record<string, Card>, rnd = Math.random): Exercise[] {
  const all = cardsOf(unit);
  const fresh = all.filter((w) => !cards[w.id]).slice(0, NEW_PER_SESSION);
  const weakest = shuffle(all.filter((w) => cards[w.id]), rnd).sort((a, b) => cards[a.id].box - cards[b.id].box);
  const focus = [...fresh, ...weakest].slice(0, Math.max(NEW_PER_SESSION, fresh.length));

  const first: Exercise[] = [];
  const second: Exercise[] = [];
  focus.forEach((item) => {
    if (!cards[item.id]) first.push({ kind: "meet", item });
    first.push({ kind: "meaning", item, options: optionsFor(item, unit, rnd) });
    second.push(
      hasAudio(item) && rnd() < 0.6
        ? { kind: "listen", item, options: optionsFor(item, unit, rnd, true) }
        : { kind: "recall", item, options: optionsFor(item, unit, rnd) },
    );
  });

  const buildable = unit.sentences.filter((s) => {
    const n = tilesOf(s.t).length;
    return n >= 3 && n <= 9;
  });
  const builds: Exercise[] = shuffle(buildable, rnd).slice(0, 2)
    .map((item) => ({ kind: "build", item, tiles: shuffle(tilesOf(item.t), rnd) }));
  const say = shuffle([...focus, ...unit.sentences].filter(hasAudio), rnd)[0];
  return [...first, ...shuffle(second, rnd), ...builds, ...(say ? [{ kind: "speak", item: say } as Exercise] : [])];
}
