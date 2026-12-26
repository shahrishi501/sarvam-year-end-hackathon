"use client";
import { useState } from "react";
import { client } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function SignOut() {
  const [failed, setFailed] = useState(false);
  async function leave() {
    try {
      const result = await client.signOut();
      if (!result.error) return window.location.replace("/");
    } catch {
      // Keep the current view until the server confirms sign-out.
    }
    setFailed(true);
  }
  return (
    <Button onClick={leave}>{failed ? "Retry sign out" : "Sign out"}</Button>
  );
}
