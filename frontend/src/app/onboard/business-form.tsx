import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { languages, request } from "@/services/business";

export function BusinessForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const categories = String(fields.categories)
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    if (!categories.length) return setError("Add at least one category.");
    if (!fields.pincode) delete fields.pincode;
    if (!fields.estimatedSkus) delete fields.estimatedSkus;
    if (!fields.description) delete fields.description;
    setBusy(true);
    try {
      await request("/onboard", { ...fields, categories });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save business.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      <h1>Tell us about your business</h1>
      <label>
        Business name
        <Input
          name="name"
          maxLength={150}
          autoComplete="organization"
          required
        />
      </label>
      <label>
        Business type
        <select name="businessType" defaultValue="WHOLESALE">
          {["Wholesale", "Retail", "Manufacturing", "Service", "Other"].map(
            (t) => (
              <option key={t} value={t.toUpperCase()}>
                {t}
              </option>
            ),
          )}
        </select>
      </label>
      <div className="pair">
        <label>
          City
          <Input
            name="city"
            autoComplete="address-level2"
            required
            maxLength={100}
          />
        </label>
        <label>
          State
          <Input
            name="state"
            autoComplete="address-level1"
            required
            maxLength={100}
          />
        </label>
      </div>
      <label>
        PIN code (optional)
        <Input
          name="pincode"
          autoComplete="postal-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
        />
      </label>
      <label>
        Categories, separated by commas
        <Input
          name="categories"
          placeholder="Water cans, Bottled water"
          required
        />
      </label>
      <label>
        Which language will you speak?
        <select name="spokenLanguage" defaultValue="hi-IN">
          {Object.entries(languages).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <details>
        <summary>More business details (optional)</summary>
        <label>
          Business description
          <textarea name="description" maxLength={1000} />
        </label>
        <label>
          Estimated number of products
          <Input name="estimatedSkus" maxLength={50} placeholder="50–100" />
        </label>
        <label>
          Catalog language
          <select name="catalogLanguage" defaultValue="en-IN">
            {Object.entries(languages).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </details>
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy}>{busy ? "Saving…" : "Open dashboard"}</Button>
    </form>
  );
}
