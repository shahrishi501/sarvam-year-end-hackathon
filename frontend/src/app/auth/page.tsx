import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { AuthForm } from "./form";

export default function AuthPage() {
  return (
    <div className="site">
      <header>
        <Brand />
      </header>
      <Suspense fallback={<p>Loading…</p>}>
        <AuthForm />
      </Suspense>
    </div>
  );
}
