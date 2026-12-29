import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Hokkien, Roman } from "../components/Hokkien";
import { Icon } from "../components/Icon";
import { Play } from "../components/Play";
import { Speak } from "../components/Speak";
import { ToneWarning } from "../components/ToneWarning";
import { autoplay } from "../lib/audio";
import { type Item, hasAudio, unitById } from "../lib/content";
import { type Exercise, buildSession, shuffle, tilesOf } from "../lib/session";
import { getState, gradeCard, openUnit } from "../lib/store";
import { useTitle } from "../lib/useTitle";

const ASK = {
  meet: "New word", meaning: "What does this mean?", listen: "Which one did you hear?",
  recall: "How do you say this?", build: "Put the sentence in order", speak: "Say it out loud",
} as const;

export function Practice() {
  const unit = unitById.get(useParams().id ?? "");
  const [round, setRound] = useState(0);
  useTitle(unit && `Practise ${unit.title}`);
  if (!unit) return <Navigate to="/" replace />;
  return <Session key={round} unitId={unit.id} again={() => setRound((r) => r + 1)} />;
}

function Session({ unitId, again }: { unitId: string; again: () => void }) {
  const unit = unitById.get(unitId)!;
  const [queue, setQueue] = useState<Exercise[]>(() => buildSession(unit, getState().cards));
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<Map<string, Item>>(new Map());
  const [learned] = useState(() => queue.filter((q) => q.kind === "meet").length);
  const top = useRef<HTMLHeadingElement>(null);
  const ex = queue[at];

  useEffect(() => openUnit(unitId), [unitId]);
  useEffect(() => { if (at > 0) top.current?.focus({ preventScroll: true }); }, [at]);

  /** Record an answer. A miss comes round again; a card is graded once its last question is done. */
  function answer(right: boolean) {
    const { item } = ex;
    const misses = right ? missed : new Map(missed).set(item.id, item);
    const later = queue.slice(at + 1);
    if (!right) {
      setMissed(misses);
      const retry: Exercise = ex.kind === "build" ? { ...ex, tiles: shuffle(ex.tiles) }
        : "options" in ex ? { ...ex, options: shuffle(ex.options) } : ex;
      setQueue([...queue, retry]);
    } else if (!later.some((q) => q.item.id === item.id && q.kind !== "speak")) {
      gradeCard(item.id, misses.has(item.id) ? "again" : "good");
    }
  }

  if (!ex)
    return (
      <section className="done">
        <span className="seal seal-big" lang="nan-Hant" aria-hidden="true">讚</span>
        <h1>Lesson finished</h1>
        <p>{learned > 0 ? `You met ${learned} new ${learned === 1 ? "card" : "cards"}. They'll come back in Review when it's time.` : "That's another round of practice done."}</p>
        {missed.size > 0 && (
          <div className="done-missed"><h2>Worth another look</h2>
            <ul className="items">{[...missed.values()].map((i) => <li className="item" key={i.id}><Play item={i} /><div className="item-body"><Hokkien item={i} /><p className="item-en">{i.en}</p></div></li>)}</ul>
          </div>
        )}
        <div className="row"><button type="button" className="btn" onClick={again}>Another round</button><Link className="btn btn-quiet" to={`/unit/${unit.id}`}>Back to {unit.title}</Link></div>
      </section>
    );

  const next = () => setAt(at + 1);
  return (
    <section className="session">
      <header className="session-bar">
        <Link to={`/unit/${unit.id}`} className="icon-btn" aria-label="Leave this lesson"><Icon name="cross" /></Link>
        <div className="bar" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={at}>
          <span style={{ transform: `scaleX(${at / queue.length})` }} />
        </div>
      </header>
      <h1 className="ask" ref={top} tabIndex={-1}>{ex.kind === "meet" && !unit.words.length ? "New saying" : ASK[ex.kind]}</h1>
      <Step key={at} ex={ex} onAnswer={answer} onNext={next} />
    </section>
  );
}

function Step({ ex, onAnswer, onNext }: { ex: Exercise; onAnswer: (right: boolean) => void; onNext: () => void }) {
  const { item } = ex;
  const audible = hasAudio(item);
  useEffect(() => { if (audible && (ex.kind === "meet" || ex.kind === "listen")) autoplay(item.id); }, [audible, ex.kind, item.id]);

  if (ex.kind === "meet" || ex.kind === "speak")
    return (
      <>
        <div className="card">
          <Hokkien item={item} />
          <p className="card-en">{item.en}</p>
          {item.note && <p className="hint">{item.note}</p>}
          {ex.kind === "meet" && <><Play item={item} big /><ToneWarning item={item} /></>}
        </div>
        {ex.kind === "speak" && <Speak item={item} />}
        <Continue label={ex.kind === "speak" ? "Done" : "Got it"} onNext={onNext} />
      </>
    );
  if (ex.kind === "build") return <Build ex={ex} onAnswer={onAnswer} onNext={onNext} />;
  return <Choose ex={ex} onAnswer={onAnswer} onNext={onNext} />;
}

function Continue({ label = "Continue", onNext }: { label?: string; onNext: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || (e.target as HTMLElement).closest("button, a, input")) return;
      e.preventDefault();
      onNext();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onNext]);
  return <div className="foot"><button type="button" className="btn btn-wide" onClick={onNext}>{label}</button></div>;
}

function Verdict({ right, item, onNext }: { right: boolean; item: Item; onNext: () => void }) {
  return (
    <div className={`verdict ${right ? "is-right" : "is-wrong"}`}>
      <div role="status" className="verdict-text">
        <strong><Icon name={right ? "check" : "cross"} />{right ? "Correct" : "Not quite"}</strong>
        {!right && <p>We'll ask this one again at the end.</p>}
      </div>
      <div className="verdict-item">{hasAudio(item) && <Play item={item} />}<div><Hokkien item={item} /><p className="item-en">{item.en}</p><ToneWarning item={item} /></div></div>
      <Continue onNext={onNext} />
    </div>
  );
}

type ChoiceEx = Extract<Exercise, { options: Item[] }>;

function Choose({ ex, onAnswer, onNext }: { ex: ChoiceEx; onAnswer: (r: boolean) => void; onNext: () => void }) {
  const { item, options, kind } = ex;
  const [picked, setPicked] = useState<string | null>(null);

  function pick(id: string) {
    if (picked) return;
    setPicked(id);
    onAnswer(id === item.id);
    if (hasAudio(item)) autoplay(item.id);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const o = options[Number(e.key) - 1];
      if (o && !e.metaKey && !e.ctrlKey && !e.altKey) pick(o.id);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <>
      <div className="card">
        {kind === "meaning" && <><Hokkien item={item} />{hasAudio(item) && <Play item={item} big />}</>}
        {kind === "listen" && <Play item={item} big />}
        {kind === "recall" && <p className="card-en card-en-big">{item.en}</p>}
      </div>
      <div className="options">
        {options.map((o, i) => (
          <button key={o.id} type="button" disabled={picked !== null} onClick={() => pick(o.id)}
            className={`option${picked && o.id === item.id ? " is-right" : ""}${picked === o.id && o.id !== item.id ? " is-wrong" : ""}`}>
            <kbd aria-hidden="true">{i + 1}</kbd>
            {kind === "meaning" ? <span>{o.en}</span> : <Hokkien item={o} />}
          </button>
        ))}
      </div>
      {picked && <Verdict right={picked === item.id} item={item} onNext={onNext} />}
    </>
  );
}

function Build({ ex, onAnswer, onNext }: { ex: Extract<Exercise, { kind: "build" }>; onAnswer: (r: boolean) => void; onNext: () => void }) {
  const { item, tiles } = ex;
  const [placed, setPlaced] = useState<number[]>([]);
  const [right, setRight] = useState<boolean | null>(null);
  const goal = useMemo(() => tilesOf(item.t).join(" "), [item.t]);

  function check() {
    const ok = placed.map((i) => tiles[i]).join(" ") === goal;
    setRight(ok);
    onAnswer(ok);
    if (hasAudio(item)) autoplay(item.id);
  }
  return (
    <>
      <div className="card">
        <p className="card-en card-en-big">{item.en}</p>
        {hasAudio(item) && <Play item={item} label="Hear it" />}
      </div>
      <div className="slots" aria-label="Your sentence" role="group">
        {placed.length === 0 && <p className="hint">Tap the words below in order.</p>}
        {placed.map((i, n) => (
          <button key={i} type="button" className="tile" disabled={right !== null} aria-label={`Remove ${tiles[i]}`}
            onClick={() => setPlaced(placed.filter((_, m) => m !== n))}><Roman text={tiles[i]} lines={false} /></button>
        ))}
      </div>
      <div className="tiles" aria-label="Words to use" role="group">
        {tiles.map((t, i) => (
          <button key={i} type="button" className="tile" disabled={right !== null || placed.includes(i)}
            onClick={() => setPlaced([...placed, i])}><Roman text={t} lines={false} /></button>
        ))}
      </div>
      {right === null
        ? <div className="foot"><button type="button" className="btn btn-wide" disabled={placed.length !== tiles.length} onClick={check}>Check</button></div>
        : <Verdict right={right} item={item} onNext={onNext} />}
    </>
  );
}
