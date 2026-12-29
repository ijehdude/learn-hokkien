import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Hokkien } from "../components/Hokkien";
import { Icon } from "../components/Icon";
import { Play } from "../components/Play";
import { Speak } from "../components/Speak";
import { ToneWarning } from "../components/ToneWarning";
import { autoplay, play, stop, usePlaying } from "../lib/audio";
import { type Line, dialogues, hasAudio } from "../lib/content";
import { finishDialogue } from "../lib/store";
import { useTitle } from "../lib/useTitle";

function Bubble({ line, roles, mine, active }: { line: Line; roles: string[]; mine: boolean; active?: boolean }) {
  return (
    <>
      {line.cue && <li className="cue">{line.cue}</li>}
      <li className={`bubble${mine ? " is-mine" : ""}${active ? " is-active" : ""}`}>
        <span className="who">{roles[line.who]}</span>
        <div className="bubble-body">
          {hasAudio(line) && <Play item={line} />}
          <div><Hokkien item={line} /><p className="item-en">{line.en}</p><ToneWarning item={line} /></div>
        </div>
      </li>
    </>
  );
}

export function Dialogue() {
  const d = dialogues.find((x) => x.id === useParams().id);
  const [role, setRole] = useState<number | null>(null);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const [running, setRunning] = useState(false);
  const run = useRef(0);
  const turn = useRef<HTMLDivElement>(null);
  const playing = usePlaying();
  useTitle(d?.title);
  useEffect(() => () => { run.current++; }, []);

  const line = d?.lines[at];
  const practising = role !== null;
  const myTurn = practising && line?.who === role;

  useEffect(() => {
    if (practising && line && hasAudio(line) && !myTurn) autoplay(line.id);
    if (practising) turn.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [practising, myTurn, line]);

  if (!d) return <Navigate to="/talk" replace />;
  const recorded = d.lines.some(hasAudio);

  async function playAll() {
    const mine = ++run.current;
    setRunning(true);
    for (const l of d!.lines.filter(hasAudio)) {
      try { await play(l.id); } catch { break; }
      if (run.current !== mine) return;
      await new Promise((r) => setTimeout(r, 350));
      if (run.current !== mine) return;
    }
    setRunning(false);
  }
  function halt() {
    run.current++;
    setRunning(false);
    stop();
  }
  function take(r: number | null) {
    halt();
    setRole(r);
    setAt(0);
    setShown(false);
  }
  function next() {
    stop();
    setShown(false);
    if (at + 1 === d!.lines.length) finishDialogue(d!.id);
    setAt(at + 1);
  }

  return (
    <article>
      <Link to="/talk" className="up"><Icon name="back" size={18} />All conversations</Link>
      <header className="page-head"><h1>{d.title}</h1><p>{d.scene}</p></header>

      {!practising && (
        <>
          {recorded && (
            <div className="row">
              <button type="button" className="btn btn-quiet" onClick={running ? halt : playAll}>
                <Icon name={running ? "stop" : "sound"} />{running ? "Stop" : "Play the recorded lines"}
              </button>
            </div>
          )}
          <p className="hint">{recorded ? "Lines with no play button haven't been recorded yet." : "This conversation hasn't been recorded yet, so it's one to read aloud."}</p>
          <ol className="chat">{d.lines.map((l) => <Bubble key={l.id} line={l} roles={d.roles} mine={l.who === 1} active={playing === l.id} />)}</ol>
          <section className="take">
            <h2>Your turn: take a part</h2>
            <p>The app takes the other side{recorded && " and plays it where there's a recording"}. Your lines show in English until you reveal them.</p>
            <div className="row">{d.roles.map((r, i) => <button key={r} type="button" className="btn" onClick={() => take(i)}>Play {r}</button>)}</div>
          </section>
        </>
      )}

      {practising && (
        <>
          <ol className="chat">{d.lines.slice(0, line && !myTurn ? at + 1 : at).map((l) => <Bubble key={l.id} line={l} roles={d.roles} mine={l.who === role} active={playing === l.id} />)}</ol>
          <div ref={turn} className="turn">
            {!line && (
              <section className="take">
                <h2>That's the whole conversation</h2>
                <p>Swap parts to practise the other side.</p>
                <div className="row">
                  <button type="button" className="btn" onClick={() => take(role === 0 ? 1 : 0)}>Play {d.roles[role === 0 ? 1 : 0]}</button>
                  <button type="button" className="btn btn-quiet" onClick={() => take(role)}>Same part again</button>
                  <Link className="btn btn-quiet" to="/talk">All conversations</Link>
                </div>
              </section>
            )}
            {line && !myTurn && <button type="button" className="btn btn-wide" onClick={next}>{at + 1 === d.lines.length ? "Finish" : "Next"}</button>}
            {line && myTurn && (
              <section className="prompt" key={line.id}>
                {line.cue && <p className="cue">{line.cue}</p>}
                <h2>Your line</h2>
                <p className="card-en card-en-big">{line.en}</p>
                {shown || line.open
                  ? <div className="prompt-answer"><Hokkien item={line} /></div>
                  : <button type="button" className="link" onClick={() => { setShown(true); if (hasAudio(line)) autoplay(line.id); }}>Show me the Hokkien</button>}
                {line.open && <p className="hint">Fill in the blank with your own answer. There's no recording for this one.</p>}
                <Speak key={line.id} item={line} hideNative={!shown && !line.open} />
                <button type="button" className="btn btn-wide" onClick={next}>{at + 1 === d.lines.length ? "Finish" : "I've said it"}</button>
              </section>
            )}
          </div>
          {line && <button type="button" className="link" onClick={() => take(null)}>Stop and read the whole conversation</button>}
        </>
      )}
    </article>
  );
}
