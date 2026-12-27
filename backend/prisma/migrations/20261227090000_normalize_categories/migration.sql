BEGIN;
LOCK TABLE "businesses", "products", "product_drafts" IN ACCESS EXCLUSIVE MODE;

CREATE TABLE "categories" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "name" TEXT NOT NULL CHECK ("name" <> '' AND "name" = btrim(regexp_replace("name", '[[:space:]]+', ' ', 'g'))),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  UNIQUE ("businessId", "id"),
  UNIQUE ("businessId", "name")
);
CREATE UNIQUE INDEX "categories_businessId_lower_name_key" ON "categories" ("businessId", lower("name"));

CREATE TEMP TABLE category_source ON COMMIT DROP AS
SELECT b.id AS owner, btrim(regexp_replace(c.label, '[[:space:]]+', ' ', 'g')) AS label, c.pos
FROM businesses b CROSS JOIN LATERAL unnest(b.categories) WITH ORDINALITY AS c(label,pos);

DO $$
DECLARE issue TEXT;
BEGIN
  SELECT owner INTO issue FROM category_source WHERE label IS NULL OR label = '' LIMIT 1;
  IF FOUND THEN RAISE EXCEPTION 'Blank category in business %. Resolve before migrating.', issue; END IF;
END $$;

INSERT INTO categories (id, "businessId", name, "updatedAt")
SELECT gen_random_uuid()::text, owner, label, CURRENT_TIMESTAMP
FROM (SELECT DISTINCT ON (owner, lower(label)) owner, label
      FROM category_source ORDER BY owner, lower(label), pos) AS unique_names;

ALTER TABLE products ADD COLUMN "categoryId" TEXT;
ALTER TABLE product_drafts ADD COLUMN "categoryId" TEXT;

UPDATE products p SET "categoryId" = c.id FROM categories c
WHERE c."businessId" = p."businessId"
AND lower(c.name) = lower(btrim(regexp_replace(p.category, '[[:space:]]+', ' ', 'g')));
UPDATE product_drafts d SET "categoryId" = c.id FROM categories c
WHERE c."businessId" = d."businessId"
AND lower(c.name) = lower(btrim(regexp_replace(d.category, '[[:space:]]+', ' ', 'g')));

DO $$
DECLARE issues TEXT;
BEGIN
  SELECT string_agg(format('%s %s (business %s, label %L)',kind,id,"businessId",category), E'\n')
  INTO issues FROM (
    SELECT 'product' AS kind,id,"businessId",category FROM products WHERE "categoryId" IS NULL
    UNION ALL
    SELECT 'draft',id,"businessId",category FROM product_drafts WHERE category IS NOT NULL AND "categoryId" IS NULL
    LIMIT 20
  ) AS unresolved;
  IF issues IS NOT NULL THEN RAISE EXCEPTION 'Unmapped categories (first 20). Resolve before migrating: %', issues; END IF;
END $$;

ALTER TABLE products ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE products ADD FOREIGN KEY ("businessId","categoryId") REFERENCES categories("businessId",id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE product_drafts ADD FOREIGN KEY ("businessId","categoryId") REFERENCES categories("businessId",id) ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE INDEX "products_businessId_categoryId_idx" ON products ("businessId","categoryId");
CREATE INDEX "product_drafts_businessId_categoryId_idx" ON product_drafts ("businessId","categoryId");

-- All non-null source references have been resolved and checked.
ALTER TABLE products DROP COLUMN category;
ALTER TABLE product_drafts DROP COLUMN category;
ALTER TABLE businesses DROP COLUMN categories;
COMMIT;
