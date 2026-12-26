"use client";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { client } from "@/lib/auth";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const callbackURL = "/onboard";

export function AuthForm() {
  const router = useRouter();
  const signup = useSearchParams().get("mode") === "signup";
  const [error, setError] = useState("");
  const [shownFor, setShownFor] = useState<boolean | null>(null);
  const visible = shownFor === signup;
  const [busy, setBusy] = useState(false);

  async function submit(data?: FormData) {
    setBusy(true);
    setError("");
    try {
      const email = String(data?.get("email") ?? "").trim();
      const password = String(data?.get("password") ?? "");
      const result = !data
        ? await client.signIn.social({
            provider: "google",
            callbackURL: window.location.origin + callbackURL,
          })
        : signup
          ? await client.signUp.email({
              name: String(data.get("name")).trim(),
              email,
              password,
            })
          : await client.signIn.email({ email, password });
      if (result.error)
        setError(
          result.error.message || "Unable to continue. Please try again.",
        );
      else if (data) router.replace(callbackURL);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="access">
      <section key={String(signup)}>
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>
        <p>
          {signup
            ? "Start your first voice catalog."
            : "Sign in to Vyapaar Saathi."}
        </p>
        <Button variant="outline" disabled={busy} onClick={() => submit()}>
          Continue with Google
        </Button>
        <div className="divider">or use email</div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit(new FormData(event.currentTarget));
          }}
        >
          {signup && (
            <>
              <label htmlFor="name">Full name</label>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                required
                pattern=".*\S.*"
              />
            </>
          )}
          <label htmlFor="email">Email address</label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <label htmlFor="password">Password</label>
          <div className="password">
            <Input
              id="password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={8}
              required
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setShownFor(visible ? null : signup)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {signup && <small>Use at least 8 characters.</small>}
          {error && <p role="alert">{error}</p>}
          <Button disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="spinner" />
                Please wait…
              </>
            ) : signup ? (
              "Create account"
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
        <p>
          {signup ? "Already have an account?" : "New to Vyapaar Saathi?"}{" "}
          <Link
            onClick={() => setError("")}
            href={signup ? "/auth" : "/auth?mode=signup"}
          >
            {signup ? "Sign in" : "Create account"}
          </Link>
        </p>
      </section>
    </div>
  );
}
