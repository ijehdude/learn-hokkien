import { type Item, hasAudio, isLocal } from "../lib/content";
import { changesDifferentlyInTaiwan } from "../lib/tones";

/** A warning on words where the Taiwanese recording doesn't match the Singapore pitch lines. */
export function ToneWarning({ item }: { item: Item }) {
  if (!hasAudio(item) || isLocal(item.id) || !changesDifferentlyInTaiwan(item.t)) return null;
  return <p className="hint">Follow the lines. The recording has Taiwan's tones.</p>;
}
