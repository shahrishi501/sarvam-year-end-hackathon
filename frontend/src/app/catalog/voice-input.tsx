import { useEffect, useRef, useState } from "react";
import { Mic, Square, Send, LoaderCircle } from "lucide-react";

export function VoiceInput({
  language,
  editing,
  busy,
  send,
  onLock,
}: {
  language: string;
  editing: boolean;
  busy: boolean;
  send: (text: string) => void;
  onLock: (active: boolean) => void;
}) {
  const [phase, setPhase] = useState<
    "idle" | "starting" | "recording" | "finishing"
  >("idle");
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  const [level, setLevel] = useState(0);
  const reset = useRef<() => void>(() => {});
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => reset.current(), []);
  const active = phase !== "idle";

  async function record() {
    setHint("");
    setPhase("starting");
    onLock(true);
    let stream: MediaStream | undefined,
      context: AudioContext | undefined,
      node: AudioWorkletNode | undefined;
    let id = "",
      closed = false,
      ending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function release() {
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      if (context && context.state !== "closed") void context.close();
      context = undefined;
    }
    function clean() {
      closed = true;
      release();
      if (id)
        void fetch("/api/live?id=" + id + "&cancel", { method: "POST" }).catch(
          () => {},
        );
      id = "";
    }
    reset.current = clean;
    function done() {
      clean();
      setPhase("idle");
      onLock(false);
      setLevel(0);
    }
    function fail() {
      if (closed) return;
      done();
      setHint(
        "Live speech interrupted. Check your microphone or type your message.",
      );
    }
    try {
      context = new AudioContext({ sampleRate: 16000 });
      await context.resume();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1 },
      });
      if (closed) {
        release();
        return;
      }
      await context.audioWorklet.addModule("/voice-processor.js");
      if (closed) return;
      const source = context.createMediaStreamSource(stream);
      node = new AudioWorkletNode(context, "voice-processor");
      const prefix = text.trim();
      // Capture immediately. Queue initial audio while the authenticated socket connects.
      let chain = (async () => {
        const response = await fetch(
          "/api/live?language=" + encodeURIComponent(language),
          { method: "POST", signal: AbortSignal.timeout(20000) },
        );
        if (response.status === 401) window.location.replace("/auth");
        if (!response.ok) throw Error();
        id = (await response.json()).id;
        if (closed) {
          clean();
          return;
        }
      })().catch(fail);
      node.port.onmessage = ({ data }: { data: Int16Array | null }) => {
        if (closed) return;
        if (data === null) release();
        else if (data.length) {
          let peak = 0;
          for (const sample of data) peak = Math.max(peak, Math.abs(sample));
          setLevel(Math.min(1, peak / 9000));
        } else return;
        chain = chain
          .then(async () => {
            if (closed) return;
            const res = await fetch(
              "/api/live?id=" + id + (data ? "" : "&stop"),
              {
                method: "POST",
                body: data
                  ? new Blob([new Uint8Array(data.buffer as ArrayBuffer)])
                  : undefined,
                signal: AbortSignal.timeout(12000),
              },
            );
            if (!res.ok) throw Error();
            const result = await res.json();
            if (closed) return;
            const transcript = [prefix, result.text].filter(Boolean).join(" ");
            setText(transcript);
            if (!data) {
              id = "";
              done();
              if (result.text.trim()) send(transcript);
              else setHint("I didn’t catch that. Try again.");
            }
          })
          .catch(fail);
      };
      stop.current = () => {
        if (ending || closed) return;
        ending = true;
        setPhase("finishing");
        node?.port.postMessage("stop");
      };
      node.onprocessorerror = fail;
      source.connect(node);
      node.connect(context.destination);
      timer = setTimeout(stop.current, 55000);
      setPhase("recording");
    } catch {
      fail();
    }
  }
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() && !active && !busy) send(text.trim());
      }}
    >
      <div className="sound" aria-hidden="true">
        {Array.from({ length: 76 }, (_, i) => (
          <i
            key={i}
            style={{
              transform:
                "scaleY(" +
                (0.08 +
                  Math.abs(Math.sin(i * 0.29) * Math.cos(i * 0.08)) *
                    (active ? 0.3 + level : 0.46)) +
                ")",
            }}
          />
        ))}
      </div>
      <textarea
        aria-label="Your message"
        rows={2}
        value={text}
        readOnly={active || busy}
        maxLength={4000}
        placeholder={
          active
            ? "Listening…"
            : editing
              ? "Change the price to ₹95…"
              : "Speak or type a product…"
        }
        onChange={(e) => setText(e.target.value)}
      />
      <div className="bar">
        <button
          type="button"
          className="btn"
          disabled={busy || phase === "starting" || phase === "finishing"}
          onClick={() => (active ? stop.current() : record())}
        >
          {phase === "recording" ? (
            <>
              <Square />
              Stop recording
            </>
          ) : active ? (
            <>
              <LoaderCircle className="spinner" />
              {phase === "starting" ? "Connecting…" : "Finishing…"}
            </>
          ) : (
            <>
              <Mic />
              {editing ? "Speak correction" : "Start recording"}
            </>
          )}
        </button>
        <button
          type="submit"
          className="send"
          aria-label="Send message"
          disabled={active || busy || !text.trim()}
        >
          <Send />
        </button>
      </div>
      <small role="status">
        {hint ||
          (phase === "recording"
            ? "Listening with Saaras. Stop to review."
            : "Saaras transcribes your audio as you speak.")}
      </small>
    </form>
  );
}
