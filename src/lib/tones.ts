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

/** The tone a syllable takes when another syllable follows it in the same group. */
export function changeTone(tone: Tone, base: string): Tone {
  const glottal = /h$/i.test(base);
  switch (tone) {
    case 1: return 7;
    case 2: return 1;
    case 3: return 2;
    case 5: return 7;
    case 7: return 3;
    case 4: return glottal ? 2 : 8;
    case 8: return glottal ? 3 : 4;
    default: return tone;
  }
}

/** Before the suffix -á a second step applies: low goes to middle, high falling goes to high. */
function changeBeforeA(tone: Tone, base: string): Tone {
  const first = changeTone(tone, base);
  if (first === 3) return 7;
  if (first === 2) return 1;
  return first;
}

/** Split one word into syllables and work out how each is said when the word stands alone. */
export function parseWord(word: string): Syllable[] {
  const [main, ...neutral] = word.split("--");
  const parts = main ? main.split("-").filter(Boolean) : [];
  const out: Syllable[] = parts.map((text, i) => {
    const base = stripTones(text);
    const tone = toneOf(text);
    const next = parts[i + 1];
    let spoken = tone;
    if (next !== undefined) spoken = next.normalize("NFC") === "á" ? changeBeforeA(tone, base) : changeTone(tone, base);
    return { text, base, tone, spoken };
  });
  for (const part of neutral)
    for (const text of part.split("-").filter(Boolean))
      out.push({ text, base: stripTones(text), tone: toneOf(text), spoken: 0 });
  return out;
}

/** "tsia̍h-pn̄g" → "tsiah8-png7", for people who prefer tone numbers. */
export function toNumbers(text: string): string {
  return text.normalize("NFC").replace(/[\p{L}\p{M}]+/gu, (s) => `${stripTones(s)}${toneOf(s)}`);
}

/** Start and end pitch on a five-point scale, and whether the syllable is cut short. */
export const SHAPES: Record<Tone, { from: number; to: number; short?: boolean }> = {
  1: { from: 5, to: 5 }, 2: { from: 5, to: 1 }, 3: { from: 2, to: 1 }, 4: { from: 3, to: 2, short: true },
  5: { from: 2, to: 4 }, 7: { from: 3, to: 3 }, 8: { from: 5, to: 5, short: true }, 9: { from: 3, to: 5 },
  0: { from: 2, to: 1, short: true },
};

export function shapeOf(s: Pick<Syllable, "base" | "spoken">) {
  const shape = SHAPES[s.spoken];
  // A stopped syllable stays short whichever tone it changes to. A lost -h does not.
  return { ...shape, short: shape.short || /[ptk]$/i.test(s.base) };
}
