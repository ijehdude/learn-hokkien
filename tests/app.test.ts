import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardsOf, content, dialogues, hasAudio, homeUnit, itemById, sandhi, tones, units } from "../src/lib/content";
import { movement, trackPitch } from "../src/lib/pitch";
import { buildSession, optionsFor, tilesOf } from "../src/lib/session";
import { DAY, type Card, WAITS, grade } from "../src/lib/srs";
import { liveStreak, nextStreak } from "../src/lib/store";
import { changeTone, parseWord, searchKey, stripTones, toNumbers, toneOf } from "../src/lib/tones";

const spoken = (w: string) => parseWord(w).map((s) => s.spoken);

describe("tones", () => {
  it("reads every tone mark", () => {
    expect(["sann", "té", "khòo", "khuah", "lâng", "phīnn", "ti̍t"].map(toneOf)).toEqual([1, 2, 3, 4, 5, 7, 8]);
  });
  it("strips and numbers", () => {
    expect(stripTones("tsia̍h-pn̄g")).toBe("tsiah-png");
    expect(toNumbers("Lí tsia̍h-pá--buē?")).toBe("Li2 tsiah8-pa2--bue7?");
    expect(searchKey("Tsia̍h-pn̄g!")).toBe("tsiahpng");
  });
  it("changes every syllable but the last", () => {
    expect(spoken("tsia̍h-pn̄g")).toEqual([3, 7]);
    expect(spoken("hué-tshia")).toEqual([1, 1]);
    expect(spoken("tshut-mn̂g")).toEqual([8, 5]);
    expect(spoken("sé-sin-khu")).toEqual([1, 7, 1]);
  });
  it("applies the second step before -á", () => {
    expect(spoken("gín-á")).toEqual([1, 2]);
    expect(spoken("tshiū-á")).toEqual([7, 2]);
    expect(spoken("io̍h-á")).toEqual([7, 2]);
    expect(spoken("toh-á")).toEqual([1, 2]);
  });
  it("keeps the main tone before a neutral syllable", () => expect(spoken("tńg--khì")).toEqual([2, 0]));
});

describe("content", () => {
  const all = [...itemById.values(), ...dialogues.flatMap((d) => d.lines), ...tones.flatMap((t) => t.words), ...sandhi.flatMap((s) => s.pair), ...content.mnemonic];
  it("has a recording for everything that claims one, and no strays", () => {
    const wanted = new Set(all.filter(hasAudio).map((i) => i.id));
    expect([...wanted].filter((id) => !existsSync(`public/audio/${id}.mp3`))).toEqual([]);
    expect(readdirSync("public/audio").filter((f) => !wanted.has(f.replace(".mp3", "")))).toEqual([]);
  });
  it("has spelling and meaning for every item", () => {
    for (const i of all) expect(i.h && i.t && i.en, i.id).toBeTruthy();
    for (const i of itemById.values()) expect(homeUnit.has(i.id)).toBe(true);
  });
  it("only marks regional words as unrecorded", () => {
    for (const i of itemById.values()) expect(hasAudio(i), i.id).toBe(!i.local);
  });
  it("teaches each tone with words of that tone", () => {
    for (const t of tones) for (const w of t.words) expect(toneOf(w.t), w.t).toBe(t.n);
  });
  it("shows tone changes that match the rules", () => {
    for (const s of sandhi) {
      const [alone, together] = s.pair;
      expect(toneOf(alone.t)).toBe(s.from);
      expect(parseWord(together.t)[0].spoken).toBe(s.to);
      expect(changeTone(s.from as 1, stripTones(alone.t))).toBe(s.to);
    }
  });
});

describe("lessons", () => {
  it("builds fair questions for every unit", () => {
    for (const u of units) for (let run = 0; run < 20; run++) {
      const ex = buildSession(u, {});
      expect(ex.length).toBeGreaterThan(8);
      for (const e of ex) {
        if ("options" in e) {
          expect(e.options).toHaveLength(4);
          expect(e.options.filter((o) => o.id === e.item.id)).toHaveLength(1);
          expect(new Set(e.options.map((o) => o.en)).size).toBe(4);
          expect(new Set(e.options.map((o) => o.t)).size).toBe(4);
        }
        if (e.kind === "listen" || e.kind === "speak") expect(hasAudio(e.item)).toBe(true);
        if (e.kind === "build") expect([...e.tiles].sort()).toEqual(tilesOf(e.item.t).sort());
      }
    }
  });
  it("moves on to new words once the first are learned", () => {
    const u = units[0];
    const cards: Record<string, Card> = {};
    for (const w of cardsOf(u).slice(0, 5)) cards[w.id] = grade(undefined, "good", 0);
    const met = buildSession(u, cards).filter((e) => e.kind === "meet").map((e) => e.item.id);
    expect(met).toEqual(cardsOf(u).slice(5, 10).map((w) => w.id));
  });
  it("never repeats an option", () => {
    for (const u of units) for (const w of cardsOf(u)) expect(new Set(optionsFor(w, u).map((o) => o.id)).size).toBe(4);
  });
});

describe("review schedule", () => {
  it("spaces out successes and resets misses", () => {
    let c = grade(undefined, "good", 0);
    expect(c).toMatchObject({ box: 1, due: DAY });
    c = grade(c, "good", c.due);
    expect(c.box).toBe(2);
    c = grade(c, "again", c.due);
    expect(c).toMatchObject({ box: 0, missed: 1 });
  });
  it("ignores cramming before a card is due", () => {
    const c = grade(undefined, "good", 0);
    expect(grade(c, "good", 1000)).toMatchObject({ box: 1, due: DAY });
    expect(grade({ ...c, box: 0, due: DAY }, "good", 0).box).toBe(1);
  });
  it("stops at the last box", () => expect(grade({ box: 6, due: 0, seen: 9, missed: 0 }, "easy", 0).box).toBe(WAITS.length - 1));
  it("counts days in a row", () => {
    const s = nextStreak({ count: 4, last: "2026-02-28" }, new Date(2026, 2, 1));
    expect(s).toEqual({ count: 5, last: "2026-03-01" });
    expect(nextStreak(s, new Date(2026, 2, 1, 23))).toEqual(s);
    expect(liveStreak(s, new Date(2026, 2, 2))).toBe(5);
    expect(liveStreak(s, new Date(2026, 2, 3))).toBe(0);
    expect(nextStreak(s, new Date(2026, 2, 3)).count).toBe(1);
  });
});

describe("pitch", () => {
  const voice = (from: number, to: number, rate = 44100, secs = 0.45) => {
    const x = new Float32Array(rate * secs);
    let phase = 0;
    for (let i = 0; i < x.length; i++) {
      phase += (2 * Math.PI * (from + ((to - from) * i) / x.length)) / rate;
      x[i] = 0.3 * (Math.sin(phase) + 0.6 * Math.sin(2 * phase) + 0.4 * Math.sin(3 * phase)) * Math.min(1, i / 800, (x.length - i) / 800);
    }
    return x;
  };
  it("tells rising, falling and level voices apart, low or high", () => {
    for (const base of [110, 220]) {
      expect(movement(trackPitch(voice(base, base * 1.4), 44100))).toBe("rises");
      expect(movement(trackPitch(voice(base * 1.5, base), 48000))).toBe("falls");
      expect(movement(trackPitch(voice(base, base), 44100))).toBe("stays level");
    }
  });
  it("follows a steep fall all the way down", () => {
    const pts = trackPitch(voice(320, 130, 44100, 0.3), 44100).flat();
    expect(pts[0].y - pts.at(-1)!.y).toBeGreaterThan(10);
  });
  it("returns nothing for silence", () => expect(trackPitch(new Float32Array(44100), 44100)).toEqual([]));
});
