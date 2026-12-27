import { type Item, hasAudio, isLocal } from "../lib/content";
import { changesDifferentlyInTaiwan } from "../lib/tones";
import { Han, Roman } from "./Hokkien";
import { Play } from "./Play";

/** The recorded Taiwanese form of a Singapore item, or a warning that the recording's tones differ. */
export function InTaiwan({ item }: { item: Item }) {
  if (item.tw)
    return (
      <div className="tw">
        <Play item={item.tw} />
        <span><span className="hint">In Taiwan</span><span className="hokkien"><Han text={item.tw.h} /><Roman text={item.tw.t} lines={false} /></span></span>
      </div>
    );
  if (hasAudio(item) && !isLocal(item.id) && changesDifferentlyInTaiwan(item.t))
    return <p className="hint">Follow the lines. The recording has Taiwan's tones.</p>;
  return null;
}
