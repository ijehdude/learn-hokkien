import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Hokkien, ToneShape } from "../components/Hokkien";
import { Icon } from "../components/Icon";
import { Play } from "../components/Play";
import { autoplay } from "../lib/audio";
import { type Item, tones } from "../lib/content";
import { shuffle } from "../lib/session";
import { scoreTone } from "../lib/store";
import { useTitle } from "../lib/useTitle";

const ROUNDS = 10;
type Q = { n: number; word: Item };

/** Every tone at least once, then a few repeats. */
function makeRound(): Q[] {
  const pick = (t: (typeof tones)[number]): Q => ({ n: t.n, word: shuffle(t.words)[0] });
  return shuffle([...tones.map(pick), ...shuffle(tones).slice(0, ROUNDS - tones.length).map(pick)]);
}

export function ToneQuiz() {
  useTitle("Tone quiz");
  const [qs, setQs] = useState(makeRound);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const q = qs[at];
  useEffect(() => { if (q) autoplay(q.word.id); }, [q]);

  if (!q)
    return (
      <section className="done">
        <h1>{right} of {ROUNDS}</h1>
        <p>{right >= 8 ? "You can hear the difference. Now try saying them." : right >= 5 ? "Good going. Short tones and level tones are the usual mix-ups." : "Everyone starts here. Listen to the tones side by side, then try again."}</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => { setQs(makeRound()); setAt(0); setPicked(null); setRight(0); }}>Go again</button>
          <Link className="btn btn-quiet" to="/tones">Back to tones</Link>
        </div>
      </section>
    );

  const chosen = picked !== null && picked !== q.n ? tones.find((t) => t.n === picked)! : null;
  return (
    <section className="session">
      <header className="session-bar">
        <Link to="/tones" className="icon-btn" aria-label="Leave the quiz"><Icon name="cross" /></Link>
        <div className="bar" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={ROUNDS} aria-valuenow={at}><span style={{ transform: `scaleX(${at / ROUNDS})` }} /></div>
      </header>
      <h1 className="ask">Which tone is this?</h1>
      <div className="card"><Play item={{ id: q.word.id, t: picked === null ? "the word" : q.word.t }} big /></div>
      <div className="tone-options">
        {tones.map((t) => (
          <button key={t.n} type="button" disabled={picked !== null}
            className={`option option-tone${picked !== null && t.n === q.n ? " is-right" : ""}${picked === t.n && t.n !== q.n ? " is-wrong" : ""}`}
            onClick={() => { const ok = t.n === q.n; setPicked(t.n); scoreTone(q.n, ok); if (ok) setRight(right + 1); }}>
            <ToneShape tone={t.n} scale={1.8} /><span>{t.n}. {t.name}</span>
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className={`verdict ${chosen ? "is-wrong" : "is-right"}`}>
          <div role="status" className="verdict-text"><strong><Icon name={chosen ? "cross" : "check"} />{chosen ? `It's tone ${q.n}` : "Correct"}</strong></div>
          <div className="verdict-item"><Play item={q.word} /><div><Hokkien item={q.word} /><p className="item-en">{q.word.en}</p></div></div>
          {chosen && <div className="verdict-item"><Play item={chosen.words[0]} /><div><p className="hint">Compare with tone {chosen.n}</p><Hokkien item={chosen.words[0]} /></div></div>}
          <div className="foot"><button type="button" className="btn btn-wide" onClick={() => { setPicked(null); setAt(at + 1); }}>Continue</button></div>
        </div>
      )}
    </section>
  );
}
