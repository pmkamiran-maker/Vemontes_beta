import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// Append reviewed content to the migration created by `supabase migration new`.
// This script never connects to a database and never edits prices or stock.
const migration = process.argv[2];
if (!migration?.endsWith(".sql")) throw new Error("Pass an existing migration SQL path.");
const read = path => JSON.parse(readFileSync(resolve(path), "utf8"));
const profiles = [...read("src/data/care/hubislab.json"), ...read("src/data/care/vemontes.json")];
const corrections = read("src/data/care/catalog-corrections.json");
const slugs = profiles.flatMap(profile => profile.slugs);
if (slugs.length !== 135 || new Set(slugs).size !== slugs.length) throw new Error("Care coverage must contain 135 distinct existing catalog SKUs.");
if (corrections.some(correction => !slugs.includes(correction.slug))) throw new Error("Orphan catalog correction.");
const profileJson = JSON.stringify(profiles);
const correctionJson = JSON.stringify(corrections);
if (profileJson.includes("$care_seed$") || correctionJson.includes("$care_names$")) throw new Error("SQL delimiter collision.");
const header = readFileSync(migration, "utf8").split("-- BEGIN GENERATED CARE CONTENT")[0].trimEnd();
const sql = `${header}

-- BEGIN GENERATED CARE CONTENT
-- Rebuild with: node scripts/generate-product-care-seed.mjs <migration.sql>
DO $care_migration$
DECLARE
  payload jsonb := $care_seed$${profileJson}$care_seed$::jsonb;
  corrections jsonb := $care_names$${correctionJson}$care_names$::jsonb;
  expected_count integer;
  matched_count integer;
  written_count integer;
BEGIN
  SELECT count(*) INTO expected_count
  FROM jsonb_array_elements(payload) profile
  CROSS JOIN LATERAL jsonb_array_elements_text(profile->'slugs') s(slug);

  SELECT count(*) INTO matched_count
  FROM jsonb_array_elements(payload) profile
  CROSS JOIN LATERAL jsonb_array_elements_text(profile->'slugs') s(slug)
  JOIN public.catalog_products p ON p.slug = s.slug;
  IF matched_count <> expected_count OR expected_count <> 135 THEN
    RAISE EXCEPTION 'Care seed expected 135 existing products, matched % of %', matched_count, expected_count;
  END IF;

  WITH content AS (
    SELECT s.slug, profile->'care' AS care
    FROM jsonb_array_elements(payload) profile
    CROSS JOIN LATERAL jsonb_array_elements_text(profile->'slugs') s(slug)
  )
  UPDATE public.catalog_products p SET
    care_details = content.care,
    description_ru = content.care->'locales'->'ru'->>'description',
    description_en = content.care->'locales'->'en'->>'description',
    description_tm = content.care->'locales'->'tm'->>'description'
  FROM content WHERE p.slug = content.slug;
  GET DIAGNOSTICS written_count = ROW_COUNT;
  IF written_count <> expected_count THEN RAISE EXCEPTION 'Incomplete care update'; END IF;

  UPDATE public.catalog_products p SET
    product_type = COALESCE(correction->>'productType', p.product_type),
    name_ru = COALESCE(correction->>'nameRu', p.name_ru),
    name_en = COALESCE(correction->>'nameEn', p.name_en),
    name_tm = COALESCE(correction->>'name', p.name_tm)
  FROM jsonb_array_elements(corrections) correction
  WHERE p.slug = correction->>'slug';
END $care_migration$;
`;
writeFileSync(migration, sql);
console.log(`Generated ${slugs.length} product guides, ${corrections.length} catalog corrections; ${Buffer.byteLength(sql)} SQL bytes.`);
