import raw from "../data/content.json";

export interface Item {
  id: string;
  h: string; // Han characters
  t: string; // Tâi-lô romanisation
  en: string;
  alt?: string[];
  note?: string;
  local?: boolean; // regional word with no recording
}
export interface Unit {
  id: string; level: number; title: string; hanji: string;
  words: Item[]; sentences: Item[];
  tips: { title: string; body: string }[];
  region?: string;
}
export interface Line extends Item { who: number; open?: boolean; cue?: string }
export interface Dialogue { id: string; level: number; title: string; scene: string; roles: string[]; lines: Line[] }
export interface ToneInfo { n: number; name: string; contour: number[]; short?: boolean; how: string; words: Item[] }
export interface Sandhi { from: number; to: number; pair: Item[]; note?: string }
interface Content {
  levels: { id: number; name: string; blurb: string }[];
  units: Unit[]; dialogues: Dialogue[]; tones: ToneInfo[]; sandhi: Sandhi[]; mnemonic: Item[];
}

export const content = raw as Content;
export const { levels, units, dialogues, tones, sandhi, mnemonic } = content;

export const unitById = new Map(units.map((u) => [u.id, u]));

/** What a unit asks you to learn: its words, or its sayings when it has no words. */
export const cardsOf = (u: Unit) => (u.words.length ? u.words : u.sentences);

export const itemById = new Map<string, Item>();
export const homeUnit = new Map<string, Unit>();
for (const u of units)
  for (const i of [...u.words, ...u.sentences]) {
    itemById.set(i.id, i);
    if (!homeUnit.has(i.id)) homeUnit.set(i.id, u);
  }

export const hasAudio = (i: { id: string }) => /^[ws]/.test(i.id);
export const audioUrl = (id: string) => `/audio/${id}.mp3`;
