import { useState } from "react";
import { play, stop, usePlaying } from "../lib/audio";
import { type Item, hasAudio } from "../lib/content";
import { Icon } from "./Icon";

/** Speaker button. Regional words without a recording say so instead. */
export function Play({ item, big, label }: { item: Pick<Item, "id" | "t">; big?: boolean; label?: string }) {
  const on = usePlaying() === item.id;
  const [failed, setFailed] = useState(false);
  if (!hasAudio(item)) return <span className="no-audio">No recording</span>;
  return (
    <button type="button" className={`play${big ? " play-big" : ""}${on ? " is-on" : ""}${label ? " play-label" : ""}`}
      aria-label={label ? undefined : `${on ? "Stop" : "Play"} ${item.t}`}
      title={failed ? "Couldn't load this recording. Check your connection and try again." : undefined}
      onClick={() => {
        if (on) return stop();
        setFailed(false);
        play(item.id).catch(() => setFailed(true));
      }}>
      <Icon name={failed ? "cross" : on ? "stop" : "sound"} size={big ? 30 : 22} />
      {label && <span>{failed ? "Couldn't load. Try again" : label}</span>}
    </button>
  );
}
