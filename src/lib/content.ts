import raw from "../data/content.json";

export interface Item {
  id: string;
  h: string; // Han characters
  t: string; // Tâi-lô romanisation
  en: string;
  alt?: string[]; // other Singapore pronunciations
  note?: string;
  tw?: { id: string; h: string; t: string }; // what Taiwan says instead, with its recording
}
export interface Unit {
  id: string; level: number; title: string; hanji: string;
  words: Item[]; sentences: Item[];
  tips: { title: string; body: string }[];
  taiwan?: string; // how Taiwan differs
}
export interface Line extends Item { who: number; open?: boolean; cue?: string }
export interface Dialogue { id: string; level: number; title: string; scene: string; roles: string[]; lines: Line[] }
export interface ToneInfo { n: number; name: string; contour: number[]; short?: boolean; how: string; words: Item[] }
export interface Sandhi { from: number; to: number; pair: Item[]; note?: string }
interface Content {
  levels: { id: number; name: string; blurb: string }[];
  units: Unit[]; dialogues: Dialogue[]; tones: ToneInfo[]; sandhi: Sandhi[]; mnemonic: Item[];
  local: Record<string, string>; // item id → file type, for recordings by a Singapore speaker
}

export const content = raw as Content;
export const { levels, units, dialogues, tones, sandhi, mnemonic, local } = content;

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

/** Dictionary items (w…, s…) come with a Taiwanese recording. A Singapore one replaces it. */
export const isLocal = (id: string) => id in local;
export const hasAudio = (i: { id: string }) => isLocal(i.id) || /^[ws]/.test(i.id);
export const audioUrl = (id: string) => (isLocal(id) ? `/audio/sg/${id}.${local[id]}` : `/audio/${id}.mp3`);

/** The clip to play for a line of conversation: its own, or else the Taiwanese version. */
export const clipOf = (i: Item) => (hasAudio(i) ? i.id : i.tw?.id);
