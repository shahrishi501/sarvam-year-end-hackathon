-- Read only. Run against the legacy schema before deploying normalize_categories.
WITH names AS (
 SELECT b.id AS business_id, btrim(regexp_replace(label,'[[:space:]]+',' ','g')) AS label
 FROM businesses b CROSS JOIN LATERAL unnest(b.categories) AS x(label)
), refs AS (
 SELECT 'product' AS kind,id,"businessId" AS business_id,category FROM products
 UNION ALL
 SELECT 'draft',id,"businessId",category FROM product_drafts WHERE category IS NOT NULL
)
SELECT kind,id,business_id,category FROM refs r
WHERE NOT EXISTS (
 SELECT 1 FROM names n WHERE n.business_id=r.business_id AND n.label <> ''
 AND lower(n.label)=lower(btrim(regexp_replace(r.category,'[[:space:]]+',' ','g')))
)
UNION ALL
SELECT 'blank business category',NULL,business_id,label FROM names WHERE label IS NULL OR label='';
