import { Link, Navigate, useParams } from "react-router-dom";
import { Hokkien, Rich } from "../components/Hokkien";
import { Icon } from "../components/Icon";
import { InTaiwan } from "../components/InTaiwan";
import { Play } from "../components/Play";
import { type Item, cardsOf, unitById } from "../lib/content";
import { KNOWN_BOX } from "../lib/srs";
import { useStore } from "../lib/store";
import { useTitle } from "../lib/useTitle";
import { learnedIn } from "./Learn";

export function ItemRow({ item, showState = true }: { item: Item; showState?: boolean }) {
  const box = useStore((s) => s.cards[item.id]?.box);
  const state = box === undefined ? null : box >= KNOWN_BOX ? "Known" : box >= 1 ? "Learning" : "Tricky";
  return (
    <li className="item">
      <Play item={item} />
      <div className="item-body">
        <Hokkien item={item} />
        <p className="item-en">{item.en}</p>
        {item.note && <p className="hint">{item.note}</p>}
        {item.alt && <p className="hint">Also said <span className="tl" lang="nan-Latn">{item.alt.join(", ")}</span></p>}
        <InTaiwan item={item} />
      </div>
      {showState && state && <span className={`state state-${state.toLowerCase()}`}>{state}</span>}
    </li>
  );
}

export function Unit() {
  const unit = unitById.get(useParams().id ?? "");
  const cards = useStore((s) => s.cards);
  useTitle(unit?.title);
  if (!unit) return <Navigate to="/" replace />;
  const total = cardsOf(unit).length;
  const done = learnedIn(unit, cards);

  return (
    <article>
      <Link to="/" className="up"><Icon name="back" size={18} />All lessons</Link>
      <header className="unit-head">
        <div>
          <h1>{unit.title}</h1>
          <p>{done ? `You've learned ${done} of ${total}.` : `${total} ${unit.words.length ? "words" : "sayings"} to learn.`}</p>
        </div>
        <Link className="btn" to={`/unit/${unit.id}/practice`}>{done === total ? "Practise again" : done ? "Keep going" : "Start practising"}</Link>
      </header>

      <section className="tips">
        {unit.tips.map((t) => <div key={t.title}><h2>{t.title}</h2><p><Rich text={t.body} /></p></div>)}
      </section>
      {unit.words.length > 0 && <section><h2>Words</h2><ul className="items items-grid">{unit.words.map((w) => <ItemRow key={w.id} item={w} />)}</ul></section>}
      {unit.sentences.length > 0 && <section><h2>{unit.words.length ? "Sentences" : "Sayings"}</h2><ul className="items">{unit.sentences.map((s) => <ItemRow key={s.id} item={s} />)}</ul></section>}
      {unit.taiwan && <aside className="region"><h2>If you're talking to someone from Taiwan</h2><p><Rich text={unit.taiwan} /></p></aside>}
    </article>
  );
}
