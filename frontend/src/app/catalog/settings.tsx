import { useState, type FormEvent } from "react";
import { BusinessForm } from "../onboard/business-form";
import { request, type Business, type Category } from "@/services/business";

export function Settings({
  business,
  update,
}: {
  business: Business;
  update: (business: Business) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function change(
    event: FormEvent<HTMLFormElement>,
    category?: Category,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    if (!name || name === category?.name) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (category) {
        const renamed = await request<Category>(
          "/business/categories/" + encodeURIComponent(category.id),
          { name },
          "PATCH",
        );
        const categoryOptions = business.categoryOptions.map((c) =>
          c.id === category.id ? renamed : c,
        );
        update({
          ...business,
          categoryOptions,
          categories: categoryOptions.map((c) => c.name),
        });
      } else {
        update(
          await request<Business>(
            "/business",
            { categories: [...business.categories, name] },
            "PATCH",
          ),
        );
        form.reset();
      }
      setMessage("Categories saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save category.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="desk">
      <section className="paper">
        <BusinessForm
          business={business}
          onSaved={(updated) => {
            update(updated);
            setMessage("Business saved.");
            setError("");
          }}
        />
      </section>
      <section className="paper">
        <h2>Categories</h2>
        <p>
          Renaming a category updates its label on existing products and drafts.
        </p>
        {business.categoryOptions.map((c) => (
          <form
            className="bar"
            key={c.id + c.name}
            onSubmit={(e) => change(e, c)}
          >
            <input
              aria-label={"Rename " + c.name}
              defaultValue={c.name}
              name="name"
              maxLength={100}
              required
            />
            <button className="link" disabled={busy}>
              Rename
            </button>
          </form>
        ))}
        <form className="bar" onSubmit={(e) => change(e)}>
          <input
            name="name"
            aria-label="New category"
            placeholder="New category"
            maxLength={100}
            required
          />
          <button className="link" disabled={busy}>
            Add
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </section>
    </div>
  );
}
