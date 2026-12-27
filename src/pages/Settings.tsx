import { useState } from "react";
import { Hokkien } from "../components/Hokkien";
import { Play } from "../components/Play";
import { itemById, units } from "../lib/content";
import { type Settings as S, changeSettings, resetProgress, useStore } from "../lib/store";
import { useTitle } from "../lib/useTitle";

function Toggle({ name, label, about }: { name: "han" | "contours" | "slow"; label: string; about: string }) {
  const on = useStore((s) => s.settings[name]);
  return (
    <label className="setting">
      <span><b>{label}</b><span className="hint">{about}</span></span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => changeSettings({ [name]: e.target.checked } as Partial<S>)} />
    </label>
  );
}

export function Settings() {
  useTitle("Settings");
  const roman = useStore((s) => s.settings.roman);
  const [asking, setAsking] = useState(false);
  const [cleared, setCleared] = useState(false);
  const sample = itemById.get("w4196") ?? units[0].words[0];
  return (
    <>
      <header className="page-head"><h1>Settings</h1></header>
      <div className="card card-sample"><Hokkien item={sample} /><Play item={sample} /></div>
      <section className="settings">
        <Toggle name="han" label="Chinese characters" about="Turn off to read romanisation only." />
        <Toggle name="contours" label="Pitch lines" about="Shows the spoken tone above each syllable of a word." />
        <Toggle name="slow" label="Slower recordings" about="Plays every clip at 70% speed." />
        <label className="setting">
          <span><b>Tone spelling</b><span className="hint">Marks are standard Tâi-lô. Numbers are easier to type.</span></span>
          <select value={roman} onChange={(e) => changeSettings({ roman: e.target.value as S["roman"] })}><option value="marks">tsia̍h</option><option value="numbers">tsiah8</option></select>
        </label>
      </section>

      <section>
        <h2>Your progress</h2>
        <p>Progress is saved in this browser only. Your voice recordings are never uploaded or kept.</p>
        <div className="row" role="status">
          {cleared ? <p>Progress cleared.</p> : asking
            ? <><button type="button" className="btn btn-danger" onClick={() => { resetProgress(); setAsking(false); setCleared(true); }}>Clear all progress</button><button type="button" className="btn btn-quiet" onClick={() => setAsking(false)}>Keep it</button></>
            : <button type="button" className="btn btn-quiet" onClick={() => setAsking(true)}>Clear progress…</button>}
        </div>
      </section>

      <section className="credits">
        <h2>Where the Hokkien comes from</h2>
        <p>Lessons teach Singapore Hokkien, based on published descriptions of how it differs from other varieties. If your family says something differently, trust them.</p>
        <p>Recordings, and the sentences that have one, are from the <a href="https://sutian.moe.edu.tw/">Dictionary of Frequently-Used Taiwanese Taigi</a> by Taiwan's Ministry of Education (教育部《臺灣台語常用詞辭典》), used unaltered under <a href="https://creativecommons.org/licenses/by-nd/3.0/tw/">CC BY-ND 3.0 TW</a>. English meanings, lessons and notes were written for this app and aren't endorsed by the Ministry.</p>
        <p>Typefaces: Huninn, Andika and Gabarito, all under the SIL Open Font License.</p>
      </section>
    </>
  );
}
