// Brand identities come from the catalog, not from product-line names.
export type BrandProduct = {
  slug: string;
  brand?: string | null;
  image?: string;
  imageKind?: string;
  isFamilyPhoto?: boolean;
};

export const brandKey = (brand?: string | null) => (brand ?? "").trim().toUpperCase();

export function getCatalogBrands<T extends BrandProduct>(products: readonly T[]) {
  const groups = new Map<string, T[]>();
  for (const product of products) {
    const key = brandKey(product.brand);
    if (!key) continue;
    const group = groups.get(key);
    if (group) group.push(product);
    else groups.set(key, [product]);
  }
  // Keep the store's principal brand first, then alphabetical order.
  return [...groups.entries()]
    .sort(([a], [b]) => a === b ? 0 : a === "VEMONTES" ? -1 : b === "VEMONTES" ? 1 : a.localeCompare(b))
    .map(([key, items]) => ({ key, name: key, count: items.length, products: items }));
}

export function filterByBrand<T extends BrandProduct>(products: readonly T[], brand?: string | null): T[] {
  const key = brandKey(brand);
  return key ? products.filter(product => brandKey(product.brand) === key) : [...products];
}

export const brandShopUrl = (key: string) => "/shop?" + new URLSearchParams({ brand: brandKey(key) });

// Use only confirmed product photos from the selected brand. No cross-brand placeholders.
const featured: Record<string, string[]> = {
  VEMONTES: ["imported-axcne-ampoule-kit-1", "imported-hyccine-booster-ampoule-3", "imported-axcne-cream-59"],
  HUBISLAB: ["imported-premialnaya-aktivnaya-ampula-b-tol-30-ml-6", "imported-moisture-max-hydro-moisturizer-120-ml-40", "imported-klinika-derma-max-brightening-50-g-43"],
};

export function getBrandPhotos<T extends BrandProduct>(products: readonly T[], brand: string): T[] {
  const key = brandKey(brand);
  const preferred = featured[key] ?? [];
  const candidates = filterByBrand(products, key)
    .filter(p => Boolean(p.image) && p.imageKind === "product" && !p.isFamilyPhoto)
    .sort((a, b) => {
      const order = (slug: string) => { const i = preferred.indexOf(slug); return i < 0 ? preferred.length : i; };
      return order(a.slug) - order(b.slug);
    });
  const seen = new Set<string>();
  return candidates.filter(p => {
    if (!p.image || seen.has(p.image)) return false;
    seen.add(p.image);
    return true;
  }).slice(0, 3);
}
