import { useState } from "react";
import {
  AudioLines,
  Boxes,
  BookOpen,
  House,
  RefreshCw,
  Settings2,
  Check,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  catalogApi,
  dashboardData,
  languages,
  type Business,
  type DashboardData,
  type Draft,
  type Review,
} from "@/services/business";
import { VoiceInput } from "./voice-input";
import { Inventory, Overview, ProductRow, money } from "./inventory";
import { Settings } from "./settings";
import { spokenUnitPrice } from "./product-fields";
import "./dashboard.css";

const tabs = [
  ["Home", House],
  ["Inventory", Boxes],
  ["Catalog", BookOpen],
  ["Business", Settings2],
] as const;
type Tab = (typeof tabs)[number][0];
type Turn = { text: string; draft: Draft };

function reviewDraft(draft: Draft): Review {
  const missingFields = [];
  if (!draft.name?.trim()) missingFields.push("name");
  if (draft.price === null) missingFields.push("price");
  if (draft.stock === null) missingFields.push("stock");
  if (!draft.categoryId || draft.category?.id !== draft.categoryId)
    missingFields.push("category");
  const remainingRevisions = Math.max(0, 3 - draft.revisionCount);
  return {
    draft,
    missingFields,
    remainingRevisions,
    canApprove: !missingFields.length,
    canVoiceUpdate: remainingRevisions > 0,
  };
}

export function Catalog({
  initial,
  preview,
}: {
  initial: DashboardData;
  preview: boolean;
}) {
  const [{ business, drafts, products }, setData] = useState(initial);
  const [tab, setTab] = useState<Tab>(preview ? "Catalog" : "Home");
  const [selected, setSelected] = useState("");
  const [rules, setRules] = useState<Record<string, Review>>({});
  const [turns, setTurns] = useState<Turn[]>([]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [language, setLanguage] = useState(business.spokenLanguage);
  const draft = drafts.find((d) => d.id === selected);
  const review = draft ? (rules[draft.id] ?? reviewDraft(draft)) : null;
  const blocked = busy || locked;

  function open(id = "", message = "") {
    setTab("Home");
    setSelected(id);
    setEditing(false);
    setTurns([]);
    setNotice(message);
    setError("");
  }
  async function run(action: () => Promise<void>) {
    if (blocked) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function send(text: string) {
    if (draft && !review?.canVoiceUpdate) return;
    return run(async () => {
      const result = draft
        ? await catalogApi.revise(draft.id, text)
        : reviewDraft(await catalogApi.create(text));
      const next = result.draft;
      setData((data) => ({
        ...data,
        drafts: [next, ...data.drafts.filter((d) => d.id !== next.id)],
      }));
      setSelected(next.id);
      setRules((prev) => ({ ...prev, [next.id]: result }));
      setEditing(false);
      setTurns((prev) => [...prev, { text, draft: next }]);
    });
  }
  function finish(approve: boolean) {
    if (!draft || (approve && !review?.canApprove)) return;
    return run(async () => {
      const product = approve ? await catalogApi.approve(draft.id) : null;
      if (!approve) await catalogApi.discard(draft.id);
      setData((data) => ({
        ...data,
        drafts: data.drafts.filter((d) => d.id !== draft.id),
        products: product
          ? [product, ...data.products.filter((p) => p.id !== product.id)]
          : data.products,
      }));
      open(
        "",
        product
          ? product.name + " added to inventory. What’s next?"
          : "Draft discarded. What would you like to add?",
      );
    });
  }
  function updateBusiness(updated: Business) {
    const labels = new Map(updated.categoryOptions.map((c) => [c.id, c]));
    function relabel<T extends { categoryId: string | null }>(item: T) {
      return item.categoryId
        ? { ...item, category: labels.get(item.categoryId) ?? null }
        : item;
    }
    setData((data) => ({
      business: updated,
      products: data.products.map(relabel),
      drafts: data.drafts.map(relabel),
    }));
    setLanguage(updated.spokenLanguage);
  }
  const refresh = () =>
    run(async () => {
      const data = await dashboardData();
      setData(data);
      setRules({});
      setEditing(false);
      setTurns([]);
      if (!data.drafts.some((d) => d.id === selected)) setSelected("");
    });
  const last = turns.at(-1)?.text;
  return (
    <>
      <div className="dash-head">
        <h1>{business.name}</h1>
        <div className="tabs">
          {tabs.map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={tab === name}
              disabled={blocked}
              onClick={() => {
                setTab(name);
                setError("");
              }}
            >
              <Icon />
              {name}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p className="problem" role="alert">
          {error}{" "}
          <button className="link" disabled={blocked} onClick={refresh}>
            Reload saved data
          </button>
        </p>
      )}
      {tab === "Business" ? (
        <Settings business={business} update={updateBusiness} />
      ) : tab === "Catalog" ? (
        <Inventory business={business} items={products} preview />
      ) : (
        <div className="desk">
          {tab === "Inventory" ? (
            <Inventory items={products} business={business} preview={false} />
          ) : (
            <section className="conversation">
              <div className="bar">
                <h2>
                  <AudioLines />
                  Vyapaar Saathi
                </h2>
                <select
                  aria-label="Speaking language"
                  disabled={blocked}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  {Object.entries(languages).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {!draft && (
                <>
                  <h3>{notice || "What would you like to add?"}</h3>
                  <p>
                    Tell me the product, price per unit, stock and category.
                  </p>
                </>
              )}
              {turns.length > 1 && (
                <details>
                  <summary>Earlier messages ({turns.length - 1})</summary>
                  {turns.slice(0, -1).map(({ text, draft: d }) => (
                    <p key={d.revisionCount}>
                      {text}
                      <br />
                      {d.name} / {d.stock ?? "?"} units / ₹{d.price ?? "?"}
                    </p>
                  ))}
                </details>
              )}
              {draft && review && (
                <div className="paper review">
                  <div className="bar">
                    <small>Pending review</small>
                    <button
                      className="link"
                      disabled={blocked}
                      onClick={() => open()}
                    >
                      Review later
                    </button>
                  </div>
                  {last && <blockquote>“{last}”</blockquote>}
                  <div className="product">
                    <div>
                      <strong>{draft.name || "Name missing"}</strong>
                      <span>{draft.category?.name ?? "Category missing"}</span>
                      <span>
                        {draft.stock === null
                          ? "Stock missing"
                          : draft.stock + " in stock"}
                      </span>
                    </div>
                    <div>
                      <strong>
                        {draft.price === null
                          ? "Price missing"
                          : money(draft.price)}
                      </strong>
                      <span>per unit</span>
                    </div>
                  </div>
                  {draft.description && <p>{draft.description}</p>}
                  <p>
                    {!review.canVoiceUpdate
                      ? "Update limit reached. Approve if complete, or discard and start fresh."
                      : review.missingFields.length
                        ? "Please provide the missing " +
                          review.missingFields.join(", ") +
                          "."
                        : editing
                          ? "What should I change?"
                          : "Does this look right?"}
                  </p>
                  <small>{review.remainingRevisions} updates remaining</small>
                  {!editing && (
                    <div className="decisions">
                      <button
                        className="btn"
                        disabled={busy || !review.canApprove}
                        onClick={() => finish(true)}
                      >
                        <Check />
                        Approve
                      </button>
                      {review.canVoiceUpdate && (
                        <button
                          disabled={busy}
                          onClick={() => setEditing(true)}
                        >
                          <Pencil />
                          Update
                        </button>
                      )}
                      <button disabled={busy} onClick={() => finish(false)}>
                        <Trash2 />
                        Discard
                      </button>
                    </div>
                  )}
                  {editing && (
                    <Correction
                      draft={draft}
                      business={business}
                      text={last}
                      blocked={blocked}
                      send={send}
                    />
                  )}
                </div>
              )}
              {(!draft || editing) && (
                <div className="paper">
                  <VoiceInput
                    key={selected}
                    language={language}
                    editing={editing}
                    busy={busy}
                    send={send}
                    onLock={setLocked}
                  />
                  {editing && (
                    <button
                      className="link"
                      disabled={blocked}
                      onClick={() => {
                        setEditing(false);
                        setError("");
                      }}
                    >
                      Cancel update
                    </button>
                  )}
                </div>
              )}
              {busy && <p role="status">Checking with the server…</p>}
              {!draft && (
                <p className="example">
                  Categories: {business.categories.join(", ")}
                </p>
              )}
            </section>
          )}
          <div className="side">
            <Overview items={products} />
            <section className="paper pending">
              <div className="bar">
                <h2>Pending drafts ({drafts.length})</h2>
                <button
                  aria-label="Refresh dashboard"
                  className="link"
                  disabled={blocked}
                  onClick={refresh}
                >
                  <RefreshCw />
                </button>
              </div>
              {!drafts.length && (
                <small>Products awaiting review will appear here.</small>
              )}
              {drafts.map((d) => (
                <button
                  key={d.id}
                  className="row"
                  disabled={blocked}
                  onClick={() => open(d.id)}
                >
                  <div>
                    <strong>{d.name || "Unnamed product"}</strong>
                    <small>
                      {d.category?.name || "No category"} / {d.stock ?? "?"}{" "}
                      units
                    </small>
                  </div>
                  <span>{d.price === null ? "Review" : money(d.price)}</span>
                </button>
              ))}
            </section>
            {tab === "Home" && (
              <section className="paper">
                <div className="bar">
                  <h2>Recent products</h2>
                  <button
                    className="link"
                    disabled={blocked}
                    onClick={() => setTab("Inventory")}
                  >
                    View all
                  </button>
                </div>
                {products.length ? (
                  products
                    .slice(0, 4)
                    .map((item) => <ProductRow item={item} key={item.id} />)
                ) : (
                  <small>Approve a draft to add it to inventory.</small>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Correction({
  draft,
  business,
  text,
  blocked,
  send,
}: {
  draft: Draft;
  business: Business;
  text?: string;
  blocked: boolean;
  send: (text: string) => void;
}) {
  const suggestion = spokenUnitPrice(text || "");
  return (
    <details className="manual">
      <summary>Edit fields directly</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const changes = [];
          for (const field of ["name", "price", "stock", "category"] as const) {
            const value = String(form.get(field)).trim();
            const before =
              field === "category" ? draft.category?.name : draft[field];
            if (value && value !== String(before ?? ""))
              changes.push(field + " to " + value);
          }
          if (changes.length && !blocked)
            send("Change " + changes.join(" and "));
        }}
      >
        <label>
          Product name
          <input
            name="name"
            defaultValue={draft.name ?? suggestion.name ?? ""}
            maxLength={180}
          />
        </label>
        <div className="pair">
          <label>
            Price (₹)
            <input
              name="price"
              type="number"
              min="0"
              max="9999999999.99"
              step="0.01"
              defaultValue={draft.price ?? suggestion.price ?? ""}
            />
          </label>
          <label>
            Stock
            <input
              name="stock"
              type="number"
              min="0"
              max="2147483647"
              defaultValue={draft.stock ?? suggestion.stock ?? ""}
            />
          </label>
        </div>
        <label>
          Category
          <select name="category" defaultValue={draft.category?.name ?? ""}>
            <option value="">Choose category</option>
            {business.categoryOptions.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <small>
          Edits are sent as a correction and use one update. Check the returned
          details.
        </small>
        <button className="link" disabled={blocked}>
          Review changes
        </button>
      </form>
    </details>
  );
}
