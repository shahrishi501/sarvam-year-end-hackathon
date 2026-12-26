import { createAuthClient } from "better-auth/react";

export const apiOrigin = process.env.NEXT_PUBLIC_API_URL!;
export const client = createAuthClient({
  baseURL: apiOrigin,
  fetchOptions: { credentials: "include" },
});
