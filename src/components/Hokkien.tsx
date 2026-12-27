import { Fragment } from "react";
import type { Item } from "../lib/content";
import { useStore } from "../lib/store";
import { type Syllable, type Tone, SHAPES, parseWord, shapeOf, toNumbers } from "../lib/tones";

const W = 26;
const H = 16;
const yAt = (level: number) => H - 2.5 - ((level - 1) / 4) * (H - 5);

/** The pitch line of one syllable. Short syllables get a short line with a stop. */
export function Shape({ from, to, short, scale = 1 }: { from: number; to: number; short?: boolean; scale?: number }) {
  const x1 = short ? 8 : 3;
  const x2 = short ? 17 : W - 3;
  return (
    <svg className="shape" width={W * scale} height={H * scale} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      <path d={`M${x1} ${yAt(from)}L${x2} ${yAt(to)}`} />
      {short && <path className="shape-stop" d={`M${x2} ${yAt(to) - 2}v4`} />}
    </svg>
  );
}
export const ToneShape = ({ tone, scale }: { tone: number; scale?: number }) => <Shape {...SHAPES[tone as Tone]} scale={scale} />;

/** Romanisation. A single word also gets its spoken pitch line above each syllable. */
export function Roman({ text, lines = true }: { text: string; lines?: boolean }) {
  const { roman, contours } = useStore((s) => s.settings);
  const show = (t: string) => (roman === "numbers" ? toNumbers(t) : t);
  const single = !/[\s＿]/.test(text);
  if (!single || !lines || !contours) return <span className="tl" lang="nan-Latn">{show(text)}</span>;
  const syllables: Syllable[] = parseWord(text);
  const firstNeutral = syllables.findIndex((s) => s.spoken === 0);
  return (
    <span className="tl tl-lines" lang="nan-Latn">
      {syllables.map((s, i) => (
        <Fragment key={i}>
          {i > 0 && <span>{i === firstNeutral ? "--" : "-"}</span>}
          <span className="syl"><Shape {...shapeOf(s)} />{show(s.text)}</span>
        </Fragment>
      ))}
    </span>
  );
}

export function Han({ text }: { text: string }) {
  const han = useStore((s) => s.settings.han);
  return han ? <span className="han" lang="nan-Hant">{text}</span> : null;
}

/** Characters over romanisation, in the reader's chosen style. */
export function Hokkien({ item, lines }: { item: Pick<Item, "h" | "t">; lines?: boolean }) {
  return <span className="hokkien"><Han text={item.h} /><Roman text={item.t} lines={lines} /></span>;
}

/** Prose with `Hokkien` marked in backticks. */
export function Rich({ text }: { text: string }) {
  return <>{text.split("`").map((part, i) => (i % 2 ? <Roman key={i} text={part} lines={false} /> : part))}</>;
}
