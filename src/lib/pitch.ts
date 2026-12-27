/** Pitch tracking (YIN), so a learner can see their tone next to the native one. */

export interface Point { x: number; y: number } // x: 0–1 through the word, y: semitones from the speaker's middle
export type Contour = Point[][]; // broken where the voice stops

const RATE = 11025;
const HOP = 0.01;
const WINDOW = 0.025; // short, so a fast fall is still nearly steady inside it
const MIN_HZ = 70;
const MAX_HZ = 450;
const CLEAR = 0.2; // YIN score for a clean voice
const ROUGH = 0.42; // still usable: creaky ends of falling tones land here

function downsample(x: Float32Array, from: number): Float32Array {
  const ratio = from / RATE;
  if (ratio <= 1) return x;
  const out = new Float32Array(Math.floor(x.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * ratio);
    const b = Math.max(a + 1, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = a; j < b; j++) sum += x[j];
    out[i] = sum / (b - a);
  }
  return out;
}

function yin(x: Float32Array, start: number, size: number, rate: number): number | null {
  const maxLag = Math.floor(rate / MIN_HZ);
  const minLag = Math.floor(rate / MAX_HZ);
  if (start + size + maxLag >= x.length) return null;
  const d = new Float32Array(maxLag + 1);
  let running = 0;
  d[0] = 1;
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const diff = x[start + i] - x[start + i + lag];
      sum += diff * diff;
    }
    running += sum;
    d[lag] = running ? (sum * lag) / running : 1;
  }
  let best = -1;
  for (let lag = minLag; lag < maxLag; lag++) {
    if (d[lag] < CLEAR) {
      while (lag + 1 < maxLag && d[lag + 1] < d[lag]) lag++;
      best = lag;
      break;
    }
    if (d[lag] < ROUGH && (best < 0 || d[lag] < d[best])) best = lag;
  }
  if (best < 1 || best >= maxLag) return null;
  const [a, b, c] = [d[best - 1], d[best], d[best + 1]];
  const bend = a - 2 * b + c;
  return rate / (best + (bend ? (a - c) / (2 * bend) : 0));
}

const median = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

export function trackPitch(input: Float32Array, sampleRate: number): Contour {
  const x = downsample(input, sampleRate);
  const rate = Math.min(sampleRate, RATE);
  const size = Math.floor(rate * WINDOW);
  const hop = Math.floor(rate * HOP);
  const loud: number[] = [];
  for (let s = 0; s + size < x.length; s += hop) {
    let sum = 0;
    for (let i = 0; i < size; i++) sum += x[s + i] ** 2;
    loud.push(Math.sqrt(sum / size));
  }
  const gate = Math.max(...loud, 0) * 0.07;
  if (gate < 0.0006) return [];

  const raw = loud.map((l, i) => (l < gate ? null : yin(x, i * hop, size, rate)));
  const voiced = raw.filter((v): v is number => v !== null);
  if (voiced.length < 4) return [];
  const middle = median(voiced);
  const semitones = raw.map((hz) => (hz === null ? null : 12 * Math.log2(hz / middle)));
  // Drop octave slips: points far from their neighbours. A steep but smooth fall survives.
  const st = semitones.map((v, i) => {
    if (v === null) return null;
    const near = semitones.slice(Math.max(0, i - 4), i + 5).filter((n): n is number => n !== null);
    return near.length < 3 || Math.abs(v - median(near)) > 6 ? null : v;
  });
  const smooth = st.map((v, i) => {
    if (v === null) return null;
    const near = st.slice(Math.max(0, i - 2), i + 3).filter((n): n is number => n !== null);
    return median(near);
  });

  const runs: { i: number; y: number }[][] = [];
  smooth.forEach((y, i) => {
    if (y === null) return;
    const last = runs.at(-1);
    if (last && i - last[last.length - 1].i <= 2) last.push({ i, y });
    else runs.push([{ i, y }]);
  });
  const kept = runs.filter((r) => r.length >= 4);
  if (!kept.length) return [];
  const start = kept[0][0].i;
  const end = kept.at(-1)!.at(-1)!.i;
  return kept.map((r) => r.map((p) => ({ x: (p.i - start) / Math.max(1, end - start), y: p.y })));
}

export type Movement = "rises" | "falls" | "stays level";

export function movement(c: Contour): Movement | null {
  const pts = c.flat();
  if (pts.length < 4) return null;
  const n = Math.max(2, Math.floor(pts.length / 5));
  const avg = (a: Point[]) => a.reduce((s, p) => s + p.y, 0) / a.length;
  const change = avg(pts.slice(-n)) - avg(pts.slice(0, n));
  return change > 2 ? "rises" : change < -2 ? "falls" : "stays level";
}

let ctx: AudioContext | null = null;
const cache = new Map<string, Contour>();

export async function contourOf(url: string): Promise<Contour> {
  const hit = cache.get(url);
  if (hit) return hit;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Recording not found (${res.status})`);
  ctx ??= new AudioContext();
  const buf = await ctx.decodeAudioData(await res.arrayBuffer());
  const contour = trackPitch(buf.getChannelData(0), buf.sampleRate);
  if (!url.startsWith("blob:")) cache.set(url, contour);
  return contour;
}
