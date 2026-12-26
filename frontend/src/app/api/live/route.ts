import { NextRequest } from "next/server";
import Socket from "next/dist/compiled/ws";
import { authorize } from "@/lib/sarvam-server";
import { createHash, randomUUID } from "node:crypto";

type Stream = {
  owner: string;
  socket: Socket;
  text: string;
  bytes: number;
  ending: boolean;
  finish: Promise<boolean>;
  dispose: () => void;
};
// A recording and its short PCM uploads share one local Next.js process.
const streams = new Map<string, Stream>();
const failure = (status = 502) =>
  Response.json(
    { message: "Live transcription interrupted. Please record again." },
    { status },
  );

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin) return failure(403);
  const owner = createHash("sha256")
    .update(
      req.cookies
        .getAll()
        .filter((c) => c.name.endsWith("session_token"))
        .map((c) => c.value)
        .join() ||
        req.headers.get("cookie") ||
        "",
    )
    .digest("hex");
  const query = req.nextUrl.searchParams;
  const id = query.get("id");
  if (id) {
    const session = streams.get(id);
    if (!session || session.owner !== owner || session.ending)
      return failure(404);
    if (query.has("cancel")) {
      session.dispose();
      return new Response(null, { status: 204 });
    }
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 64000) return failure(413);
    const chunk = Buffer.from(await req.arrayBuffer());
    session.bytes += chunk.length;
    if (session.bytes > 32000 * 60 || chunk.length > 64000) {
      session.dispose();
      return failure(413);
    }
    if (chunk.length) session.socket.send(chunk);
    if (query.has("stop")) {
      session.ending = true;
      session.socket.send(JSON.stringify({ event: "speech_end" }));
      session.socket.send(JSON.stringify({ event: "end" }));
      const timer = setTimeout(session.dispose, 8000);
      const ok = await session.finish;
      clearTimeout(timer);
      if (!ok) return failure();
    }
    return Response.json({ text: session.text });
  }
  const key = await authorize(req);
  if (typeof key !== "string") return key;
  const lang = query.get("language") || "auto";
  if (!/^([a-z]{2}-IN|auto)$/.test(lang)) return failure(400);
  const token = randomUUID();
  const socket = new Socket(
    "wss://api.sarvam.ai/speech-to-text-realtime/ws?model=saaras:v4&mode=codemix&endpointing=manual&sample_rate=16000&encoding=linear16&language_code=" +
      lang,
    { headers: { "api-subscription-key": key }, handshakeTimeout: 8000 },
  );
  let ready!: (ok: boolean) => void, done!: (ok: boolean) => void;
  const started = new Promise<boolean>((resolve) => {
    ready = resolve;
  });
  const finish = new Promise<boolean>((resolve) => {
    done = resolve;
  });
  let closed = false;
  const timer = setTimeout(dispose, 75000);
  const handshake = setTimeout(dispose, 10000);
  function dispose() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    clearTimeout(handshake);
    streams.delete(token);
    ready(false);
    done(false);
    socket.terminate();
  }
  const session: Stream = {
    owner,
    socket,
    text: "",
    bytes: 0,
    ending: false,
    finish,
    dispose,
  };
  socket.on("error", dispose);
  socket.on("close", dispose);
  let final = "";
  socket.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.event === "session.begin") {
        clearTimeout(handshake);
        socket.send(JSON.stringify({ event: "speech_start" }));
        streams.set(token, session);
        ready(true);
      }
      if (msg.event === "transcript.partial")
        session.text = (final + " " + msg.text).trim();
      if (msg.event === "transcript.final")
        session.text = final = (final + " " + msg.text).trim();
      if (msg.event === "error") dispose();
      if (msg.event === "session.end") {
        done(true);
        dispose();
      }
    } catch {
      dispose();
    }
  });
  if (!(await started)) return failure();
  return Response.json({ id: token });
}
