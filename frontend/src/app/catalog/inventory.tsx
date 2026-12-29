import { useState } from "react";
import { Printer, Search } from "lucide-react";
import type { Business, Product } from "@/services/business";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
});
export const money = (price: string | number) => currency.format(Number(price));

export function ProductRow({ item }: { item: Product }) {
  return (
    <div className="row">
      <div>
        <strong>{item.name}</strong>
        <small>
          {item.category?.name || "Uncategorized"} / {money(item.price)} per{" "}
          {item.unit || "unit"}
        </small>
        {item.status === "INACTIVE" && <small>Inactive</small>}
      </div>
      <span>
        {item.stock === 0 ? "Out of stock" : item.stock + " in stock"}
      </span>
    </div>
  );
}

export function Overview({ items }: { items: Product[] }) {
  const units = items.reduce((sum, p) => sum + p.stock, 0);
  const paise = items.reduce(
    (sum, p) => sum + Math.round(Number(p.price) * 100) * p.stock,
    0,
  );
  return (
    <section className="paper totals">
      <h2>Stock overview</h2>
      <div className="figures">
        <div>
          <strong>{items.length}</strong>
          <small>Products</small>
        </div>
        <div>
          <strong>{units}</strong>
          <small>Units</small>
        </div>
        <div>
          <strong>{money(paise / 100)}</strong>
          <small>Stock value</small>
        </div>
      </div>
      <small>
        {items.filter((p) => p.stock === 0).length} out of stock /{" "}
        {items.filter((p) => p.status === "INACTIVE").length} inactive
      </small>
    </section>
  );
}

function EarlierInventory({ businessId }: { businessId: string }) {
  const [backup] = useState(() => {
    try {
      const records = JSON.parse(
        localStorage.getItem("inventory:" + businessId) ?? "[]",
      );
      return Array.isArray(records) && records.length ? records : null;
    } catch {
      return null;
    }
  });
  if (!backup) return null;
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "earlier-inventory.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <details>
      <summary>Earlier browser inventory ({backup.length})</summary>
      <p>
        These records are stored on this device. They are excluded from server
        totals. Check pending drafts before adding them again.
      </p>
      <button className="link" onClick={download}>
        Download JSON
      </button>
    </details>
  );
}

export function Inventory({
  items,
  business,
  preview,
}: {
  items: Product[];
  business: Business;
  preview: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState("");
  const visible = items.filter(
    (p) =>
      (!preview || p.status === "ACTIVE") &&
      (!category || p.categoryId === category) &&
      (!filter || (filter === "empty" ? p.stock === 0 : p.status === filter)) &&
      [p.name, p.category?.name, p.description]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className={preview ? "showcase" : "paper"}>
      <div className="bar">
        <h2>
          {preview ? "Product catalog" : "Inventory"} ({visible.length})
        </h2>
        {preview && (
          <button
            className="link"
            disabled={!visible.length}
            onClick={() => window.print()}
          >
            <Printer />
            Print or save PDF
          </button>
        )}
      </div>
      {preview && (
        <p>
          {business.city}, {business.state}
        </p>
      )}
      <div className="filters">
        <label className="finder">
          <Search />
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search products"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {business.categoryOptions.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {!preview && (
          <select
            aria-label="Status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All products</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="empty">Out of stock</option>
          </select>
        )}
      </div>
      {!preview && <EarlierInventory businessId={business.id} />}
      {!visible.length && (
        <p>
          {query || category || filter
            ? "No matching products."
            : preview
              ? "No active products to display."
              : "Approved products will appear here."}
        </p>
      )}
      {preview ? (
        <div className="cards">
          {visible.map((item) => (
            <article key={item.id} className="paper">
              <small>{item.category?.name}</small>
              <h3>{item.name}</h3>
              {item.description && <p>{item.description}</p>}
              <div className="bar">
                <strong>
                  {money(item.price)} / {item.unit || "unit"}
                </strong>
                <small>{item.stock ? "Available" : "Out of stock"}</small>
              </div>
            </article>
          ))}
        </div>
      ) : (
        visible.map((item) => <ProductRow key={item.id} item={item} />)
      )}
    </section>
  );
}
