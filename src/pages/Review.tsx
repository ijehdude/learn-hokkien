import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Hokkien } from "../components/Hokkien";
import { Play } from "../components/Play";
import { autoplay } from "../lib/audio";
import { type Item, hasAudio, itemById } from "../lib/content";
import { type Grade, describeWait, grade, isDue } from "../lib/srs";
import { getState, gradeCard, useStore } from "../lib/store";
import { useTitle } from "../lib/useTitle";

const LIMIT = 20;
const GRADES: { g: Grade; label: string }[] = [{ g: "again", label: "Forgot" }, { g: "good", label: "Got it" }, { g: "easy", label: "Easy" }];

const dueItems = (): Item[] => {
  const now = Date.now();
  return Object.entries(getState().cards).filter(([id, c]) => itemById.has(id) && isDue(c, now))
    .sort((a, b) => a[1].due - b[1].due).slice(0, LIMIT).map(([id]) => itemById.get(id)!);
};

export function Review() {
  useTitle("Review");
  const cards = useStore((s) => s.cards);
  const [queue, setQueue] = useState(dueItems);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const item = queue[at];
  // Alternate direction: read it one time, recall it the next.
  const recall = item ? (cards[item.id]?.seen ?? 0) % 2 === 0 : false;

  function reveal() {
    setOpen(true);
    if (hasAudio(item)) autoplay(item.id);
  }
  function rate(g: Grade) {
    gradeCard(item.id, g);
    if (g === "again") setQueue([...queue, item]);
    setOpen(false);
    setAt(at + 1);
  }
  useEffect(() => {
    if (!item) return;
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!open && (e.key === " " || e.key === "Enter") && !(e.target as HTMLElement).closest("button, a")) { e.preventDefault(); reveal(); }
      else if (open && GRADES[Number(e.key) - 1]) rate(GRADES[Number(e.key) - 1].g);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  if (!item) {
    const all = Object.values(cards);
    const more = dueItems();
    const soonest = all.length ? Math.min(...all.map((c) => c.due)) - Date.now() : 0;
    return (
      <section className="empty">
        <h1>{at > 0 ? "Review finished" : all.length ? "Nothing to review yet" : "Your review pile is empty"}</h1>
        {more.length > 0 ? <p>{more.length} more {more.length === 1 ? "card is" : "cards are"} waiting.</p>
          : all.length ? <p>The next card comes back in {describeWait(Math.max(soonest, 60_000))}. Spacing them out is what makes them stick.</p>
          : <p>Words you practise in lessons come back here just before you'd forget them.</p>}
        <div className="row">
          {more.length > 0 && <button type="button" className="btn" onClick={() => { setQueue(more); setAt(0); }}>Keep reviewing</button>}
          <Link className={more.length ? "btn btn-quiet" : "btn"} to="/">Go to lessons</Link>
        </div>
      </section>
    );
  }

  const now = Date.now();
  return (
    <section className="session">
      <header className="session-bar"><div className="bar" role="progressbar" aria-label="Review progress" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={at}><span style={{ transform: `scaleX(${at / queue.length})` }} /></div><span className="hint">{queue.length - at} left</span></header>
      <h1 className="ask">{recall ? "How do you say this?" : "What does this mean?"}</h1>
      <div className="card" key={at}>
        {recall && !open ? <p className="card-en card-en-big">{item.en}</p> : <><Hokkien item={item} />{hasAudio(item) && <Play item={item} big />}</>}
        {open && <div role="status"><p className="card-en">{item.en}</p>{item.note && <p className="hint">{item.note}</p>}</div>}
      </div>
      <div className="foot">
        {open ? <div className="grades">{GRADES.map(({ g, label }) => (
          <button key={g} type="button" className={`btn grade grade-${g}`} onClick={() => rate(g)}><span>{label}</span><small>{describeWait(grade(cards[item.id], g, now).due - now)}</small></button>
        ))}</div> : <button type="button" className="btn btn-wide" onClick={reveal}>Show the answer</button>}
      </div>
    </section>
  );
}
