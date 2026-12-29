import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { Hokkien, Rich, ToneShape } from "../components/Hokkien";
import { Play } from "../components/Play";
import { Speak } from "../components/Speak";
import { type Item, mnemonic, sandhi, tones } from "../lib/content";
import { useStore } from "../lib/store";
import { useTitle } from "../lib/useTitle";

export function Tones() {
  useTitle("Tones");
  const score = useStore((s) => s.toneScore);
  const [practice, setPractice] = useState<Item | null>(null);
  return (
    <>
      <header className="page-head">
        <h1>Tones</h1>
        <p>Hokkien has seven tones. The line over each word shows where your voice goes: high or low, held or moving, long or cut short.</p>
        <div className="row"><Link className="btn" to="/tones/quiz">Test your ear</Link></div>
      </header>

      <ul className="tone-list">
        {tones.map((t) => {
          const s = score[t.n];
          return (
            <li key={t.n} className="tone">
              <div className="tone-head">
                <span className="tone-shape"><ToneShape tone={t.n} scale={2.4} /></span>
                <div><h2>{t.n}. {t.name}</h2><p>{t.how}</p>{s && <p className="hint">You've picked this out {s.right} of {s.total} times.</p>}</div>
              </div>
              <ul className="tone-words">
                {t.words.slice(0, 4).map((w) => (
                  <li key={w.id}><Play item={w} /><button type="button" className="tone-word" aria-expanded={practice?.id === w.id} onClick={() => setPractice(practice?.id === w.id ? null : w)}><Hokkien item={w} lines={false} /><span className="item-en">{w.en}</span></button></li>
                ))}
              </ul>
              {practice && t.words.some((w) => w.id === practice.id) && <Speak item={practice} />}
            </li>
          );
        })}
      </ul>
      <p className="hint">Tap a word to record yourself saying it. There's no tone 6: it merged with tone 2 long ago, and the numbering kept the gap.</p>

      <section>
        <h2>All of them in one line</h2>
        <p>A traditional memory aid, one word for each tone in order: 1, 2, 3, 4, 5, 6 (same as 2), 7, 8.</p>
        <ul className="mnemonic">{mnemonic.map((m) => <li key={m.id}><Hokkien item={m} /><span className="item-en">{m.en}</span><Play item={m} /></li>)}</ul>
      </section>

      <section>
        <h2>Tones change in company</h2>
        <p><Rich text="Say a word alone and it keeps its own tone. Put another syllable after it and it shifts. Only the last syllable of a group stays put. Romanisation always shows the original tone, but the lines in this app show what people say in Singapore. The recordings are by speakers from Taiwan, so tones 2 and 5 sound different in them." /></p>
        <div className="scroll">
          <table className="sandhi">
            <thead><tr><th scope="col">Shift</th><th scope="col">On its own</th><th scope="col">With company</th></tr></thead>
            <tbody>
              {sandhi.map((s) => (
                <Fragment key={s.from}>
                  <tr>
                    <th scope="row"><span className="shift"><ToneShape tone={s.from} /><span>{s.from} to {s.to}</span><ToneShape tone={s.to} /></span></th>
                    {s.pair.map((w) => <td key={w.id}><span className="cell"><Play item={w} /><span><Hokkien item={w} /><span className="item-en">{w.en}</span></span></span></td>)}
                  </tr>
                  {s.note && <tr className="sandhi-note"><td colSpan={3}>{s.note}</td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Don't memorise the table. Learn whole words by ear, and use this when something sounds different from how it's written.</p>
      </section>
    </>
  );
}
