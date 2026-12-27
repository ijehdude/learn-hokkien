import { useDeferredValue, useMemo, useState } from "react";
import { homeUnit, itemById, levels } from "../lib/content";
import { searchKey } from "../lib/tones";
import { useTitle } from "../lib/useTitle";
import { ItemRow } from "./Unit";

const ALL = [...itemById.values()].map((item) => ({
  item, level: homeUnit.get(item.id)!.level, tl: searchKey([item.t, ...(item.alt ?? [])].join(" ")), en: item.en.toLowerCase(),
}));

export function Words() {
  useTitle("Words");
  const [text, setText] = useState("");
  const [level, setLevel] = useState(0);
  const q = useDeferredValue(text.trim());
  const found = useMemo(() => {
    const en = q.toLowerCase();
    const tl = searchKey(q);
    const rank = (x: (typeof ALL)[number]) => (x.en === en || x.tl === tl || x.item.h === q ? 0 : x.en.startsWith(en) || (tl && x.tl.startsWith(tl)) ? 1 : 2);
    return ALL.filter((x) => (!level || x.level === level) && (!q || x.en.includes(en) || (tl !== "" && x.tl.includes(tl)) || x.item.h.includes(q)))
      .sort((a, b) => (q ? rank(a) - rank(b) : 0));
  }, [q, level]);

  return (
    <>
      <header className="page-head"><h1>Words</h1><p>Everything in the lessons. Search in English, romanised Hokkien (tone marks optional) or characters.</p></header>
      <div className="search">
        <label className="sr" htmlFor="q">Search words and sentences</label>
        <input id="q" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Try “eat”, “tsiah” or 食" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <label className="sr" htmlFor="lv">Level</label>
        <select id="lv" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
          <option value={0}>All levels</option>
          {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
      <p className="hint" role="status">{found.length ? `${found.length} ${found.length === 1 ? "result" : "results"}` : "No matches. Try a shorter word, or drop the tone marks."}</p>
      <ul className="items items-grid">{found.map((x) => <ItemRow key={x.item.id} item={x.item} />)}</ul>
    </>
  );
}
