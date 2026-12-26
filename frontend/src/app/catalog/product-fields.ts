import type { Draft } from "@/services/business";

type Fields = Partial<Pick<Draft, "name" | "price" | "stock">>;

// A trailing "की 1" describes the unit price, not the stock count.
export function spokenUnitPrice(text: string): Fields {
  const phrase = text
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/[“”"]/g, "")
    .trim()
    .replace(/[.!?।]+$/u, "");
  const match = phrase.match(
    /^(\d{1,9})\s+([^₹,;]{1,180}?)\s*,?\s+(?:at\s+)?(?:₹|rs\.?|inr)\s*(\d{1,10}(?:\.\d{1,2})?)\s*(?:(?:की|का|के|ki|ka|ke)\s*(?:1|एक|ek)|each|per unit|प्रति नग)$/iu,
  );
  if (!match) return {};
  const name = match[2]
    .replace(
      /\s+(?:की|का|के|ki|ka|ke)\s+(?=cans?|bottles?|packets?|boxes|box|कैन|बोतल)/iu,
      " ",
    )
    .trim();
  if (!/\p{L}/u.test(name) || /(?:total|कुल|और|\band\b|\bplus\b)/iu.test(name))
    return {};
  return { name, price: match[3], stock: Number(match[1]) };
}

export function fillMissing(
  fields: Partial<Draft>,
  extra: Fields,
): Partial<Draft> {
  return {
    ...fields,
    name: fields.name?.trim() || extra.name || null,
    stock: fields.stock ?? extra.stock ?? null,
    price:
      fields.price == null || String(fields.price).trim() === ""
        ? (extra.price ?? null)
        : fields.price,
  };
}
