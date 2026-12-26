import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { NextRequest } from "next/server";

async function subscriptionKey() {
  if (process.env.SARVAM_API_KEY) return process.env.SARVAM_API_KEY;
  const file = resolve(process.cwd(), "../backend/.env");
  return parseEnv(await readFile(file, "utf8")).SARVAM_API_KEY;
}

function error(message: string, status: number) {
  return Response.json({ message }, { status });
}

export async function authorize(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin)
    return error("Invalid request origin.", 403);
  const cookie = req.headers.get("cookie");
  if (!cookie) return error("Please sign in again.", 401);
  try {
    const session = await fetch(
      process.env.NEXT_PUBLIC_API_URL + "/api/auth/get-session",
      {
        headers: { cookie },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!session.ok && session.status !== 401)
      return error("Unable to verify your session.", 503);
    if (!session.ok || !(await session.json())?.user?.id)
      return error("Please sign in again.", 401);
  } catch {
    return error("Unable to verify your session.", 503);
  }

  const key = await subscriptionKey().catch(() => undefined);
  return key || error("Voice service unavailable.", 503);
}
