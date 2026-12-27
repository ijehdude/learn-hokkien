import { useCallback, useEffect, useRef, useState } from "react";
import { stop as stopAudio } from "./audio";

const MAX_MS = 12_000;

/** Records one take at a time. Nothing leaves the browser. */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const live = useRef(true);
  const starting = useRef(false);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      if (rec.current?.state === "recording") rec.current.stop();
    };
  }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const start = useCallback(async () => {
    if (starting.current || rec.current?.state === "recording") return;
    starting.current = true;
    setError(null);
    stopAudio();
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
        throw new Error("unsupported");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((t) => t.stop());
      if (!live.current) return release();
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      rec.current = r;
      const limit = setTimeout(() => r.state === "recording" && r.stop(), MAX_MS);
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => {
        clearTimeout(limit);
        release();
        if (!live.current) return;
        setRecording(false);
        if (chunks.length) setUrl(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
      };
      r.start();
      setRecording(true);
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError" ? "The microphone is blocked. Allow it for this site in your browser settings, then try again."
        : name === "NotFoundError" ? "No microphone found. Plug one in, or practise by speaking along."
        : "This browser can't record. You can still practise by speaking along.",
      );
    } finally {
      starting.current = false;
    }
  }, []);

  const stop = useCallback(() => { if (rec.current?.state === "recording") rec.current.stop(); }, []);
  const clear = useCallback(() => setUrl(null), []);
  return { recording, url, error, start, stop, clear };
}
