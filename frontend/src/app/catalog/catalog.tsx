import { useState } from "react";
import {
  AudioLines,
  Boxes,
  House,
  Plus,
  Minus,
  Check,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import {
  languages,
  request,
  type Business,
  type Draft,
  type Product,
} from "@/services/business";
import { fillMissing, spokenUnitPrice } from "./product-fields";
import { VoiceInput } from "./voice-input";
import "./dashboard.css";

type Turn = { text: string; draft: Draft };
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
});
const money = (n: string | number) => rupees.format(Number(n));

async function extract(
  text: string,
  editing: boolean,
): Promise<Partial<Draft>> {
  // Handle unambiguous replacement commands without asking a model to infer missing fields.
  if (editing) {
    const command = text.trim().replace(/[.!?।]+$/u, "");
    const price = command.match(
      /^(?:(?:change|set|update) (?:the )?)?(?:unit price|price|rate|daam|कीमत|दाम)\s*(?:to|is|ko|को|=|:)?\s*₹?\s*(\d{1,10}(?:\.\d{1,2})?)\s*(?:rupees?|rupaye|रुपये|रुपए|each)?\s*(?:kar do|karo|कर दो|करो)?$/iu,
    );
    if (price) return { price: price[1] };
    const stock = command.match(
      /^(?:(?:change|set|update) (?:the )?)?(?:stock|quantity|स्टॉक)\s*(?:to|is|ko|को|=|:)?\s*(\d{1,9})\s*(?:units?|pieces?|kar do|karo|कर दो|करो)?$/iu,
    );
    if (stock) return { stock: Number(stock[1]) };
  }
  const response = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript: text, editing }),
  });
  if (response.status === 401) window.location.replace("/auth");
  if (!response.ok)
    throw new Error("I couldn’t understand that. Please try again.");
  return response.json();
}

function readInventory(key: string): Product[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export function Catalog({
  business,
  productCount,
}: {
  business: Business;
  productCount: number;
}) {
  const key = "inventory:" + business.id;
  const [items, setItems] = useState<Product[]>(() => readInventory(key));
  const [inventory, setInventory] = useState(false);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState(business.spokenLanguage);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [remote, setRemote] = useState(false);
  const [serial, setSerial] = useState(0);
  const draft = turns.at(-1)?.draft;
  const filtered = items.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const stock = items.reduce((sum, p) => sum + p.stock, 0);
  const value = items.reduce((sum, p) => sum + Number(p.price) * p.stock, 0);
  function save(next: Product[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setError("");
      return true;
    } catch {
      setError("Browser storage unavailable. Your changes were not saved.");
      return false;
    }
  }
  function fresh(message: string) {
    setTurns([]);
    setNotice(message);
    setEditing(false);
    setError("");
    setRemote(false);
    setSerial((n) => n + 1);
  }
  async function send(text: string) {
    if (busy || (draft && draft.revisionCount >= 3)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let fields: Partial<Draft>;
      if (!draft) {
        try {
          fields = await request<Draft>("/catalog/drafts", {
            transcript: text,
          });
          setRemote(true);
        } catch (err) {
          if (
            !(err instanceof Error) ||
            err.message !== "Internal server error"
          )
            throw err;
          fields = {};
        }
        const explicit = spokenUnitPrice(text);
        fields = fillMissing(fields, explicit);
        if (!fields.name || fields.price == null || fields.stock == null) {
          // A successful draft response can still be incomplete. Keep its ID
          // and existing fields, even if the second extractor is unavailable.
          try {
            fields = fillMissing(fields, await extract(text, false));
          } catch {
            if (
              !fields.id &&
              !fields.name &&
              fields.price == null &&
              fields.stock == null
            )
              throw new Error(
                "Couldn't extract product details. Please try again.",
              );
          }
        }
      } else fields = await extract(text, true);
      if (draft && !fields.name && fields.price == null && fields.stock == null)
        throw new Error(
          "I missed the product details. Try saying a name, price or quantity.",
        );
      const next: Draft = {
        id: draft?.id || fields.id || crypto.randomUUID(),
        name: fields.name ?? draft?.name ?? null,
        price: fields.price ?? draft?.price ?? null,
        stock: fields.stock ?? draft?.stock ?? null,
        revisionCount: draft ? draft.revisionCount + 1 : 0,
        version: fields.version ?? draft?.version ?? 0,
      };
      setTurns([...turns, { text, draft: next }]);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function approve() {
    if (!draft?.name || draft.price === null || draft.stock === null) return;
    const item = {
      id: draft.id,
      name: draft.name,
      price: draft.price,
      stock: draft.stock,
    };
    if (save([item, ...items]))
      fresh(item.name + " added to this browser’s inventory. What’s next?");
  }
  function list(products: Product[], editable: boolean) {
    return products.map((item) => (
      <div key={item.id} className="row">
        <div>
          <strong>{item.name}</strong>
          <small>{money(item.price)} per unit</small>
        </div>
        {!editable ? (
          <span>{item.stock} in stock</span>
        ) : (
          <div className="counter">
            <button
              disabled={!item.stock}
              aria-label={"Decrease " + item.name}
              onClick={() => adjust(item, -1)}
            >
              <Minus />
            </button>
            <b>{item.stock}</b>
            <button
              aria-label={"Increase " + item.name}
              onClick={() => adjust(item, 1)}
            >
              <Plus />
            </button>
          </div>
        )}
      </div>
    ));
  }
  function adjust(item: Product, delta: number) {
    save(
      items.map((p) =>
        p.id === item.id ? { ...p, stock: Math.max(0, p.stock + delta) } : p,
      ),
    );
  }
  const snapshot = (
    <section className="paper totals">
      <h2>Stock overview</h2>
      <div className="figures">
        <div>
          <strong>{items.length}</strong>
          <small>Products</small>
        </div>
        <div>
          <strong>{stock}</strong>
          <small>Units</small>
        </div>
        <div>
          <strong>{money(value)}</strong>
          <small>Stock value</small>
        </div>
      </div>
      <small>
        Inventory is saved in this browser only.
        {productCount > 0 && " Server products excluded: " + productCount + "."}
      </small>
    </section>
  );
  return (
    <>
      <div className="dash-head">
        <h1>{business.name}</h1>
        <div className="tabs">
          <button aria-pressed={!inventory} onClick={() => setInventory(false)}>
            <House />
            Home
          </button>
          <button
            disabled={locked || busy}
            aria-pressed={inventory}
            onClick={() => setInventory(true)}
          >
            <Boxes />
            Inventory
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="desk">
        {inventory ? (
          <section className="paper">
            <div className="bar">
              <h2>Inventory</h2>
              <button className="link" onClick={() => setInventory(false)}>
                <Plus />
                {draft ? "Review draft" : "Add product"}
              </button>
            </div>
            <label className="finder">
              <Search />
              <input
                type="search"
                placeholder="Search inventory"
                aria-label="Search inventory"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {list(filtered, true)}
            {!filtered.length && (
              <p>
                {items.length
                  ? "No matching products."
                  : "Approve a product on Home to start tracking stock."}
              </p>
            )}
          </section>
        ) : (
          <section className="conversation">
            <div className="bar">
              <h2>
                <AudioLines />
                Vyapaar Saathi
              </h2>
              <select
                aria-label="Speaking language"
                disabled={locked || busy}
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
                <p>Tell me one product, its price and how many you have.</p>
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
            {draft && (
              <div className="paper review" key={draft.revisionCount}>
                <blockquote>“{turns.at(-1)?.text}”</blockquote>
                <div className="product">
                  <div>
                    <strong>{draft.name || "Name missing"}</strong>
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
                <p>
                  {editing
                    ? "What should I change?"
                    : draft.revisionCount >= 3
                      ? "Three changes used. Approve, start fresh or try again later."
                      : !draft.name ||
                          draft.stock === null ||
                          draft.price === null
                        ? "Can you tell me the missing details?"
                        : "Does this look right?"}
                </p>
                {editing && (
                  <details className="manual">
                    <summary>Edit fields directly</summary>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const fields = new FormData(event.currentTarget);
                        const name = String(fields.get("name")).trim();
                        if (!name || locked || busy) return;
                        const stock = Number(fields.get("stock"));
                        const price = String(fields.get("price"));
                        setTurns([
                          ...turns,
                          {
                            text: "Updated product details",
                            draft: {
                              ...draft,
                              name,
                              stock,
                              price,
                              revisionCount: draft.revisionCount + 1,
                            },
                          },
                        ]);
                        setError("");
                        setEditing(false);
                      }}
                    >
                      <label>
                        Product name
                        <input
                          required
                          name="name"
                          maxLength={180}
                          defaultValue={draft.name ?? ""}
                        />
                      </label>
                      <div className="pair">
                        <label>
                          Price (₹)
                          <input
                            required
                            name="price"
                            type="number"
                            min="0"
                            max="9999999999.99"
                            step="0.01"
                            defaultValue={draft.price ?? ""}
                          />
                        </label>
                        <label>
                          Stock
                          <input
                            required
                            name="stock"
                            type="number"
                            min="0"
                            max="2147483647"
                            defaultValue={draft.stock ?? ""}
                          />
                        </label>
                      </div>
                      <button className="link" disabled={busy || locked}>
                        Review changes
                      </button>
                    </form>
                  </details>
                )}
                {!editing && (
                  <div className="decisions">
                    <button
                      className="btn"
                      disabled={
                        !draft.name ||
                        draft.price === null ||
                        draft.stock === null
                      }
                      onClick={approve}
                    >
                      <Check />
                      Approve
                    </button>
                    {draft.revisionCount < 3 && (
                      <button onClick={() => setEditing(true)}>
                        <Pencil />
                        Update
                      </button>
                    )}
                    <button onClick={() => fresh("Let’s start fresh.")}>
                      <Trash2 />
                      {draft.revisionCount >= 3 ? "Start fresh" : "Discard"}
                    </button>
                  </div>
                )}
                <small>
                  {remote ? "Server draft stays pending. " : ""}Changes apply in
                  this browser only.
                </small>
              </div>
            )}
            {(!draft || editing) && (
              <div className="paper">
                <VoiceInput
                  key={serial}
                  language={language}
                  editing={editing}
                  busy={busy}
                  send={send}
                  onLock={setLocked}
                />
                {busy && <p role="status">I’m checking the details…</p>}
                {editing && (
                  <button
                    className="link"
                    disabled={busy || locked}
                    onClick={() => setEditing(false)}
                  >
                    Cancel update
                  </button>
                )}
              </div>
            )}
            {!draft && (
              <p className="example">
                Try saying “50 Bisleri cans at 90 rupees each.”
              </p>
            )}
          </section>
        )}
        <div className="side">
          {snapshot}
          {!inventory && (
            <section className="paper">
              <div className="bar">
                <h2>Recent products</h2>
                <button
                  className="link"
                  disabled={busy || locked}
                  onClick={() => setInventory(true)}
                >
                  View all
                </button>
              </div>
              {items.length ? (
                list(items.slice(0, 4), false)
              ) : (
                <div className="empty">
                  <Boxes />
                  <p>Your first approved product will appear here.</p>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
