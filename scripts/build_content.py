#!/usr/bin/env python3
"""Join content/curriculum.json with Taiwan's MOE Taiwanese dictionary.

Every word and sentence is looked up in the dictionary. The spelling comes from
there, and so does the recording. Anything that does not match stops the build.

Usage:
  curl -LO https://sutian.moe.edu.tw/media/senn/ods/kautian.ods
  python3 scripts/build_content.py kautian.ods

Standard library only. Entry pages are cached in .cache/, and clips already in
public/audio/ are not downloaded again.
"""
import collections
import concurrent.futures as cf
import html
import http.client
import json
import pathlib
import re
import sys
import threading
import time
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache" / "entries"
AUDIO = ROOT / "public" / "audio"
HOST = "sutian.moe.edu.tw"
WORKERS = 6

TABLE = "{urn:oasis:names:tc:opendocument:xmlns:table:1.0}"
TEXT = "{urn:oasis:names:tc:opendocument:xmlns:text:1.0}"
OFFICE = "{urn:oasis:names:tc:opendocument:xmlns:office:1.0}"


def nfc(s):
    return unicodedata.normalize("NFC", s)


def read_sheets(path, wanted):
    sheets, name, rows, row = {}, None, None, None
    with zipfile.ZipFile(path) as z, z.open("content.xml") as f:
        for event, el in ET.iterparse(f, events=("start", "end")):
            if event == "start":
                if el.tag == TABLE + "table":
                    name, rows = el.get(TABLE + "name"), []
                elif el.tag == TABLE + "table-row":
                    row = []
            elif el.tag == TABLE + "table-cell":
                text = "\n".join("".join(p.itertext()) for p in el.findall(TEXT + "p"))
                value = el.get(OFFICE + "value")
                if not text and value is not None:
                    text = value[:-2] if value.endswith(".0") else value
                repeat = int(el.get(TABLE + "number-columns-repeated", "1"))
                row.extend([text] * (repeat if repeat < 60 else 1))
            elif el.tag == TABLE + "table-row":
                if name in wanted and any(row):
                    rows.append(row + [""] * (8 - len(row)))
                el.clear()
            elif el.tag == TABLE + "table":
                if name in wanted:
                    sheets[name] = rows[1:]
                if wanted <= sheets.keys():
                    return sheets
    raise SystemExit(f"Sheets missing from dataset: {wanted - sheets.keys()}")


_local = threading.local()


def fetch(path):
    """GET over one kept-alive connection per worker, so handshakes are paid once."""
    last = None
    for attempt in range(4):
        try:
            conn = getattr(_local, "conn", None)
            if conn is None:
                conn = _local.conn = http.client.HTTPSConnection(HOST, timeout=20)
            conn.request("GET", path, headers={"User-Agent": "Mozilla/5.0 (content build)"})
            res = conn.getresponse()
            body = res.read()
            if res.status == 200:
                return body
            last = f"HTTP {res.status}"
        except (OSError, http.client.HTTPException) as e:
            last = e
        _local.conn = None
        time.sleep(1 + attempt)
    raise SystemExit(f"Could not download {path}: {last}")


def write_whole(path, data):
    """Rename into place, so an interrupted run never leaves half a file."""
    tmp = path.with_suffix(".part")
    tmp.write_bytes(data)
    tmp.replace(path)


def entry_page(entry_id):
    path = CACHE / f"{entry_id}.html"
    if not path.exists():
        write_whole(path, fetch(f"/zh-hant/su/{entry_id}/"))
    return path.read_text("utf-8")


def sentence_clip(entry_id, hanji):
    """The clip URL that sits beside this exact sentence on the entry page."""
    page = entry_page(entry_id)
    for item in re.findall(r'<li class="mb-3">(.*?)</li>', page, re.S):
        first = re.search(r'<span class="mb-0">(.*?)</span>', item, re.S)
        clip = re.search(r'data-src="(/media/[^"]+\.mp3)"', item)
        if first and clip:
            text = html.unescape(re.sub(r"<[^>]+>", "", first.group(1)))
            if nfc(re.sub(r"\s", "", text)) == nfc(re.sub(r"\s", "", hanji)):
                return clip.group(1)
    return None


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    CACHE.mkdir(parents=True, exist_ok=True)
    AUDIO.mkdir(parents=True, exist_ok=True)
    sheets = read_sheets(sys.argv[1], {"詞目", "例句"})

    by_id, by_hanji = {}, collections.defaultdict(list)
    for r in sheets["詞目"]:
        by_id[r[0]] = r
        by_hanji[re.sub("【.*?】", "", r[2])].append(r)
    examples = {r[6]: r for r in sheets["例句"] if r[6]}

    cur = json.loads((ROOT / "content" / "curriculum.json").read_text("utf-8"))
    errors, clips, need_page, proverb_pages = [], {}, {}, []

    def word(entry):
        hanji, tl, en, *flags = entry
        if "local" in flags:
            return {"id": f"x-{unicodedata.normalize('NFD', tl).encode('ascii', 'ignore').decode()}",
                    "h": hanji, "t": nfc(tl), "en": en, "local": True}
        for r in by_hanji.get(hanji, []):
            forms = [nfc(re.sub("【.*?】", "", x)).strip() for x in re.split("[/、]", r[3])]
            if nfc(tl) == forms[0] and r[5]:
                wid = f"w{r[0]}"
                clips[wid] = f"/media/senn/mp3/imtong/subak/{int(r[0]) // 1000}/{r[0]}.mp3"
                out = {"id": wid, "h": hanji, "t": forms[0], "en": en}
                if forms[1:]:
                    out["alt"] = forms[1:]
                return out
        errors.append(f"word not found with a recording: {hanji} {tl}")
        return None

    def sentence(key, en):
        r = examples.get(key)
        if not r:
            errors.append(f"sentence not found: {key}")
            return None
        sid = f"s{key}"
        need_page[sid] = (r[0], r[3])
        return {"id": sid, "h": r[3], "t": nfc(r[4]).strip(), "en": en}

    units = []
    for u in cur["units"]:
        out = {k: u[k] for k in ("id", "level", "title", "hanji", "tips")}
        if "region" in u:
            out["region"] = u["region"]
        out["words"] = [w for w in map(word, u["words"]) if w]
        out["sentences"] = [s for s in (sentence(*x) for x in u["sentences"]) if s]
        for pid, en, meaning in u.get("proverbs", []):
            r = by_id.get(str(pid))
            if not r or not r[5]:
                errors.append(f"proverb not found with a recording: {pid}")
                continue
            proverb_pages.append(str(pid))
            out["sentences"].append({"id": f"w{pid}", "h": r[2], "t": nfc(r[3]).split("/")[0],
                                     "en": en, "note": meaning})
        units.append(out)

    dialogues = []
    for d in cur["dialogues"]:
        lines = []
        for who, src, en, *cue in d["lines"]:
            if isinstance(src, dict):
                line = {"id": f"o-{d['id']}-{len(lines)}", "h": src["open"][0],
                        "t": nfc(src["open"][1]), "en": en, "open": True}
            else:
                line = sentence(src, en)
            if line:
                line = {**line, "who": who}
                if cue:
                    line["cue"] = cue[0]
                lines.append(line)
        dialogues.append({**{k: d[k] for k in ("id", "level", "title", "scene", "roles")}, "lines": lines})

    tones = [{**t, "words": [w for w in map(word, t["words"]) if w]} for t in cur["tones"]]
    sandhi = [{**s, "pair": [w for w in map(word, s["pair"]) if w]} for s in cur["sandhi"]]
    mnemonic = [w for w in map(word, cur["mnemonic"]) if w]
    if errors:
        raise SystemExit("\n".join(errors))

    with cf.ThreadPoolExecutor(WORKERS) as pool:
        list(pool.map(entry_page, sorted({e for e, _ in need_page.values()} | set(proverb_pages))))
        for pid in proverb_pages:  # filed under hashed folders, so read the path off the page
            clip = re.search(r'data-src="(/media/[^"]+\.mp3)"', entry_page(pid))
            if clip:
                clips[f"w{pid}"] = clip.group(1)
            else:
                errors.append(f"no recording on the entry page: proverb {pid}")
        for sid, (entry_id, hanji) in need_page.items():
            url = sentence_clip(entry_id, hanji)
            if url:
                clips[sid] = url
            else:
                errors.append(f"no recording on the entry page: {sid} {hanji}")
        if errors:
            raise SystemExit("\n".join(errors))

        def save(item):
            cid, url = item
            path = AUDIO / f"{cid}.mp3"
            if not path.exists():
                data = fetch(url)
                if not (data[:3] == b"ID3" or data[:1] == b"\xff"):
                    raise SystemExit(f"not an mp3: {url}")
                write_whole(path, data)
        list(pool.map(save, clips.items()))

    for stale in AUDIO.glob("*.mp3"):
        if stale.stem not in clips:
            stale.unlink()

    data = {"levels": cur["levels"], "units": units, "dialogues": dialogues,
            "tones": tones, "sandhi": sandhi, "mnemonic": mnemonic}
    out = ROOT / "src" / "data" / "content.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", "utf-8")
    size = sum(p.stat().st_size for p in AUDIO.glob("*.mp3"))
    print(f"{len(units)} units, {len(dialogues)} dialogues, {len(clips)} clips, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
