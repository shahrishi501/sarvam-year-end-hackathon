import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { languages, request, type Business } from "@/services/business";

export function BusinessForm({
  business,
  onSaved,
}: {
  business?: Business;
  onSaved?: (updated: Business) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const categories = String(fields.categories ?? "")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    if (!business && !categories.length)
      return setError("Add at least one category.");
    if (!fields.pincode) delete fields.pincode;
    if (!fields.estimatedSkus) delete fields.estimatedSkus;
    if (!fields.description) delete fields.description;
    setBusy(true);
    try {
      if (business) {
        const patch: Record<string, unknown> = {};
        for (const key of [
          "name",
          "city",
          "state",
          "businessType",
          "pincode",
          "estimatedSkus",
          "description",
          "spokenLanguage",
          "catalogLanguage",
        ] as const) {
          const next = fields[key] ?? null;
          if (next !== business[key]) patch[key] = next;
        }
        if (!Object.keys(patch).length) {
          setError("No changes to save.");
          return;
        }
        const updated = await request<Business>("/business", patch, "PATCH");
        onSaved?.(updated);
        return;
      }
      await request("/onboard", { ...fields, categories });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save business.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      {business ? (
        <h2>Business details</h2>
      ) : (
        <h1>Tell us about your business</h1>
      )}
      <label>
        Business name
        <Input
          name="name"
          defaultValue={business?.name ?? ""}
          maxLength={150}
          autoComplete="organization"
          required
        />
      </label>
      <label>
        Business type
        <select
          name="businessType"
          defaultValue={business?.businessType ?? "WHOLESALE"}
        >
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
            defaultValue={business?.city ?? ""}
            autoComplete="address-level2"
            required
            maxLength={100}
          />
        </label>
        <label>
          State
          <Input
            name="state"
            defaultValue={business?.state ?? ""}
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
          defaultValue={business?.pincode ?? ""}
          autoComplete="postal-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
        />
      </label>
      {!business && (
        <label>
          Categories, separated by commas
          <Input
            name="categories"
            placeholder="Water cans, Bottled water"
            required
          />
        </label>
      )}
      <label>
        Which language will you speak?
        <select
          name="spokenLanguage"
          defaultValue={business?.spokenLanguage ?? "hi-IN"}
        >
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
          <textarea
            name="description"
            defaultValue={business?.description ?? ""}
            maxLength={1000}
          />
        </label>
        <label>
          Estimated number of products
          <Input
            name="estimatedSkus"
            defaultValue={business?.estimatedSkus ?? ""}
            maxLength={50}
            placeholder="50–100"
          />
        </label>
        <label>
          Catalog language
          <select
            name="catalogLanguage"
            defaultValue={business?.catalogLanguage ?? "en-IN"}
          >
            {Object.entries(languages).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </details>
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy}>
        {busy ? "Saving…" : business ? "Save details" : "Open dashboard"}
      </Button>
    </form>
  );
}
