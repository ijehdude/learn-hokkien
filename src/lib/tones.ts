/** Tâi-lô romanisation: reading tones, tone change (sandhi), and tone numbers. */

export type Tone = 1 | 2 | 3 | 4 | 5 | 7 | 8 | 9 | 0; // 0 = neutral, said lightly after "--"

const MARKS: Record<string, Tone> = {
  "\u0301": 2, "\u0300": 3, "\u0302": 5, "\u0304": 7, "\u030d": 8, "\u030b": 9,
};
const MARK = /[\u0300-\u030d]/;
const STOP = /[ptkh]$/i;

export interface Syllable {
  text: string; // with its tone mark
  base: string; // without it
  tone: Tone; // as written
  spoken: Tone; // after tone change
}

export function toneOf(syllable: string): Tone {
  for (const ch of syllable.normalize("NFD")) if (MARKS[ch] !== undefined) return MARKS[ch];
  return STOP.test(syllable) ? 4 : 1;
}

export function stripTones(text: string): string {
  return [...text.normalize("NFD")].filter((c) => !MARK.test(c)).join("").normalize("NFC");
}

/** Loose form for search: no tones, hyphens, case or punctuation. */
export function searchKey(text: string): string {
  return stripTones(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/** The tone a syllable takes in Singapore when another follows it in the same group. */
const CHANGED: Record<Tone, Tone> = { 1: 7, 2: 5, 3: 2, 4: 2, 5: 3, 7: 3, 8: 3, 9: 9, 0: 0 };
export const changeTone = (tone: Tone): Tone => CHANGED[tone];

/** Split one word into syllables and work out how each is said when the word stands alone. */
export function parseWord(word: string): Syllable[] {
  const [main, ...neutral] = word.split("--");
  const parts = main ? main.split("-").filter(Boolean) : [];
  const out: Syllable[] = parts.map((text, i) => {
    const tone = toneOf(text);
    return { text, base: stripTones(text), tone, spoken: i < parts.length - 1 ? changeTone(tone) : tone };
  });
  for (const part of neutral)
    for (const text of part.split("-").filter(Boolean))
      out.push({ text, base: stripTones(text), tone: toneOf(text), spoken: 0 });
  return out;
}

/** Tones 2 and 5 change differently in Taiwan, so a Taiwanese recording of this word won't match its lines. */
export function changesDifferentlyInTaiwan(word: string): boolean {
  return !/\s/.test(word) && parseWord(word).some((s) => s.spoken !== s.tone && (s.tone === 2 || s.tone === 5) && s.spoken !== 0);
}

/** "tsia̍h-pn̄g" → "tsiah8-png7", for people who prefer tone numbers. */
export function toNumbers(text: string): string {
  return text.normalize("NFC").replace(/[\p{L}\p{M}]+/gu, (s) => `${stripTones(s)}${toneOf(s)}`);
}

/** Start and end pitch in Singapore on a five-point scale, and whether the syllable is cut short. */
export const SHAPES: Record<Tone, { from: number; to: number; short?: boolean }> = {
  1: { from: 4, to: 4 }, 2: { from: 4, to: 2 }, 3: { from: 2, to: 1 }, 4: { from: 3, to: 2, short: true },
  5: { from: 2, to: 4 }, 7: { from: 2, to: 2 }, 8: { from: 4, to: 4, short: true }, 9: { from: 3, to: 5 },
  0: { from: 2, to: 1, short: true },
};

export function shapeOf(s: Pick<Syllable, "base" | "spoken">) {
  const shape = SHAPES[s.spoken];
  return { ...shape, short: shape.short || STOP.test(s.base) }; // still cut short after a tone change
}
