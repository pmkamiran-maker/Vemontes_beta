-- Seed the 135 product-gallery images imported from the owner's Drive library.
-- The numeric suffix of the catalog slug matches the image's three-digit filename.
-- Keep existing gallery edits: assign only to products with no gallery entries.
update public.catalog_products
set image_gallery = jsonb_build_array(
  '/media/catalog-gallery/' ||
  lpad(substring(slug from '-([0-9]+)$'), 3, '0') ||
  '.jpg'
)
where image_gallery = '[]'::jsonb
  and substring(slug from '-([0-9]+)$') ~ '^([1-9]|[1-9][0-9]|1[0-2][0-9]|13[0-5])$';
