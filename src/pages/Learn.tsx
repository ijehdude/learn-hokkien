import { Link } from "react-router-dom";
import { Hokkien } from "../components/Hokkien";
import { Play } from "../components/Play";
import { type Unit, cardsOf, itemById, levels, units } from "../lib/content";
import { dueItems } from "../lib/session";
import type { Card } from "../lib/srs";
import { liveStreak, useStore } from "../lib/store";
import { useTitle } from "../lib/useTitle";

export const learnedIn = (u: Unit, cards: Record<string, Card>) =>
  cardsOf(u).filter((w) => (cards[w.id]?.box ?? 0) >= 1).length;

export const DAILY = ["s1653-2-1", "s4729-1-1", "s2439-12-1", "s9094-1-1", "w27161", "w27073", "w26865"];

export function Learn() {
  useTitle();
  const { cards, streak, lastUnit } = useStore((s) => s);
  const now = new Date();
  const days = liveStreak(streak, now);
  const due = dueItems(cards, now.getTime()).length;
  const started = Object.keys(cards).length > 0;
  // Carry on from the last lesson opened, then look for the next unfinished one after it.
  const from = Math.max(0, units.findIndex((u) => u.id === lastUnit));
  const next = [...units.slice(from), ...units.slice(0, from)].find((u) => learnedIn(u, cards) < cardsOf(u).length) ?? units[from];
  const dayNumber = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
  const phrase = itemById.get(started ? DAILY[dayNumber % DAILY.length] : DAILY[0]) ?? units[0].sentences[0];

  return (
    <>
      <section className="sign">
        <h1 className="sr">Learn Hokkien</h1>
        <div className="sign-phrase"><Hokkien item={phrase} /><Play item={phrase} big /></div>
        <p className="sign-en">{phrase.en}</p>
        <div className="sign-actions">
          <Link className="btn btn-gold" to={`/unit/${next.id}/practice`}>{started ? `Continue: ${next.title}` : "Start your first lesson"}</Link>
          {due > 0 && <Link className="btn btn-line" to="/review">Review {due} {due === 1 ? "card" : "cards"}</Link>}
          {days > 1 && <p className="streak"><b>{days}</b> days in a row</p>}
        </div>
      </section>

      {!started && (
        <p className="lead">Learn the Hokkien people speak in Singapore. The recordings are native speakers from Taiwan, so the app points out where they differ. Start anywhere: nothing is locked.</p>
      )}
      <nav className="levels" aria-label="Levels">
        {levels.map((l) => <a key={l.id} href={`#level-${l.id}`}>{l.name}</a>)}
      </nav>

      {levels.map((l) => (
        <section key={l.id} className="menu" id={`level-${l.id}`} aria-labelledby={`level-${l.id}-name`}>
          <header><h2 id={`level-${l.id}-name`}>{l.name}</h2><p>{l.blurb}</p></header>
          <ul>
            {units.filter((u) => u.level === l.id).map((u) => {
              const total = cardsOf(u).length;
              const done = learnedIn(u, cards);
              return (
                <li key={u.id}>
                  <Link to={`/unit/${u.id}`} className={done === total ? "menu-row is-done" : "menu-row"}>
                    <span className="menu-han" lang="nan-Hant" aria-hidden="true">{u.hanji}</span>
                    <span className="menu-title">{u.title}</span>
                    <span className="menu-dots" aria-hidden="true" />
                    <span className="menu-count">{done > 0 ? `${done} of ${total}` : `${total} ${u.words.length ? "words" : "sayings"}`}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
