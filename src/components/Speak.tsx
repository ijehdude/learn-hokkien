import { useEffect, useState } from "react";
import { playUrl, stop as stopAudio, usePlaying } from "../lib/audio";
import { type Item, audioUrl, hasAudio, isLocal } from "../lib/content";
import { type Contour, contourOf, movement } from "../lib/pitch";
import { useRecorder } from "../lib/recorder";
import { Icon } from "./Icon";
import { Play } from "./Play";

const W = 320;
const H = 120;
const PAD = 10;

function paths(c: Contour, span: number) {
  return c.map((run) => run.map((p, i) =>
    `${i ? "L" : "M"}${(PAD + p.x * (W - 2 * PAD)).toFixed(1)} ${(H / 2 - (p.y / span) * (H / 2 - PAD)).toFixed(1)}`).join(""));
}

function PitchChart({ native, mine, who }: { native: Contour; mine: Contour; who: string }) {
  const span = Math.max(5, ...[...native.flat(), ...mine.flat()].map((p) => Math.abs(p.y)));
  const a = movement(native);
  const b = movement(mine);
  return (
    <figure className="pitch">
      <figcaption>
        <span className="key key-native">{who} speaker</span>
        <span className="key key-mine">You</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Pitch from start to end. The native voice ${a ?? "could not be measured"}. Yours ${b ?? "could not be measured"}.`}>
        <line className="pitch-mid" x1={PAD} x2={W - PAD} y1={H / 2} y2={H / 2} />
        {paths(native, span).map((d, i) => <path key={`n${i}`} className="pitch-native" d={d} />)}
        {paths(mine, span).map((d, i) => <path key={`m${i}`} className="pitch-mine" d={d} />)}
      </svg>
      <p className="hint">Match the shape of the line. It shows how pitch moves, not how high your voice is, so level tones 1 and 7 look the same here.</p>
    </figure>
  );
}

/** Hear it, record yourself, and compare by ear and by pitch. */
export function Speak({ item, hideNative }: { item: Item; hideNative?: boolean }) {
  const { recording, url, error, start, stop, clear } = useRecorder();
  const playing = usePlaying();
  const [pair, setPair] = useState<{ native: Contour; mine: Contour } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const native = hasAudio(item);

  useEffect(clear, [item.id, clear]);
  useEffect(() => {
    setPair(null);
    setNote(null);
    if (!url) return;
    let live = true;
    Promise.all([contourOf(url), native ? contourOf(audioUrl(item.id)) : Promise.resolve([] as Contour)])
      .then(([mine, theirs]) => {
        if (!live) return;
        if (!mine.length) setNote("Too quiet to measure your pitch. Move closer to the microphone and try again.");
        else if (native) setPair({ native: theirs, mine });
      })
      .catch(() => live && setNote("Couldn't draw the pitch lines, but you can still compare by ear."));
    return () => { live = false; };
  }, [url, item.id, native]);

  return (
    <div className="speak">
      <div className="speak-row">
        {native && !hideNative && <Play item={item} label="Hear it" />}
        <button type="button" className={`record${recording ? " is-on" : ""}`} onClick={recording ? stop : start}>
          <Icon name={recording ? "stop" : "mic"} />
          <span>{recording ? "Stop" : url ? "Record again" : "Record yourself"}</span>
        </button>
        {url && !recording && (
          <button type="button" className={`play play-label${playing === "me" ? " is-on" : ""}`}
            onClick={() => (playing === "me" ? stopAudio() : void playUrl(url, "me").catch(() => setNote("Couldn't play your recording.")))}>
            <Icon name={playing === "me" ? "stop" : "sound"} /><span>Hear yourself</span>
          </button>
        )}
      </div>
      <div role="status">
        {recording && <p className="hint">Listening. Say it, then press Stop.</p>}
        {error && <p className="problem">{error}</p>}
        {note && <p className="hint">{note}</p>}
      </div>
      {pair && !hideNative && <PitchChart {...pair} who={isLocal(item.id) ? "Singapore" : "Taiwanese"} />}
    </div>
  );
}
