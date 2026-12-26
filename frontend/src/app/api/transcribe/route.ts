import { NextRequest } from "next/server";
import { authorize } from "@/lib/sarvam-server";
const maxBytes = 4 * 1024 * 1024;
function error(message: string, status: number) {
  return Response.json({ message }, { status });
}

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return error("Invalid request origin.", 403);
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data"))
    return error("An audio upload is required.", 415);
  const length = Number(req.headers.get("content-length"));
  if (!length || length > maxBytes) return error("Record a shorter clip.", 413);

  const key = await authorize(req);
  if (typeof key !== "string") return key;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const language = form?.get("language_code");
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > maxBytes ||
    !/^audio\/(webm|ogg|mp4|wav)(;|$)/i.test(file.type)
  )
    return error("Record a valid audio clip.", 400);
  if (typeof language !== "string" || !/^[a-z]{2}-IN$/.test(language))
    return error("Select a speaking language.", 400);

  const payload = new FormData();
  payload.set("file", file);
  payload.set("model", "saaras:v4");
  payload.set("mode", "codemix");
  payload.set("language_code", language);
  try {
    const response = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: payload,
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok)
      return error(
        response.status === 429
          ? "Voice service is busy. Try again later."
          : "Saaras could not transcribe this clip. Try recording again.",
        502,
      );
    const { transcript } = await response.json();
    if (typeof transcript !== "string" || !transcript.trim())
      return error("No speech detected. Try again.", 422);
    return Response.json(
      { transcript: transcript.trim() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return error("Voice service unavailable. Try again.", 502);
  }
}
