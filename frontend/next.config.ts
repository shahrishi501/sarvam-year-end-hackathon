import type { NextConfig } from "next";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

// Never load the backend environment into process.env or the client bundle.
function backendOrigin() {
  const file = resolve(process.cwd(), "../backend/.env");
  const base = process.env.NEXT_PUBLIC_API_URL ||
    (existsSync(file) ? parseEnv(readFileSync(file, "utf8")).BETTER_AUTH_URL : undefined);
  if (!base) throw new Error("Set NEXT_PUBLIC_API_URL or configure BETTER_AUTH_URL in backend/.env.");
  const url = new URL(base);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid backend URL.");
  return url.origin;
}

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_API_URL: backendOrigin() },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
};

export default nextConfig;
