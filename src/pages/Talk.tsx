import { Link } from "react-router-dom";
import { Hokkien } from "../components/Hokkien";
import { dialogues, levels } from "../lib/content";
import { useStore } from "../lib/store";
import { useTitle } from "../lib/useTitle";

export function Talk() {
  useTitle("Talk");
  const talked = useStore((s) => s.talked);
  return (
    <>
      <header className="page-head">
        <h1>Talk</h1>
        <p>Listen to a conversation, then take one of the parts and say your lines out loud.</p>
      </header>
      <ul className="scenes">
        {dialogues.map((d) => (
          <li key={d.id}>
            <Link to={`/talk/${d.id}`} className="scene">
              <span className="scene-line"><Hokkien item={d.lines[0]} /></span>
              <span className="scene-title">{d.title}</span>
              <span className="scene-about">{d.scene}</span>
              <span className="scene-meta">{levels[d.level - 1].name}{talked[d.id] ? `, finished ${talked[d.id] === 1 ? "once" : `${talked[d.id]} times`}` : ""}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
