import { describe, expect, it } from "vitest";
import { brandKey, brandShopUrl, filterByBrand, getBrandPhotos, getCatalogBrands } from "@/data/catalogBrands";

const products = [
  { slug: "v1", brand: " Vemontes ", image: "/v1.webp", imageKind: "product" },
  { slug: "h1", brand: "HUBISLAB", image: "/h1.webp", imageKind: "product" },
  { slug: "v2", brand: "VEMONTES", image: "/v1.webp", imageKind: "product" },
  { slug: "h2", brand: "hubislab", image: "/pending.webp", imageKind: "pending" },
  { slug: "n1", brand: null, image: "/unknown.webp", imageKind: "product" },
  { slug: "new", brand: "NEW BRAND", image: "/new.webp", imageKind: "product" },
];

describe("catalog brand selection", () => {
  it("derives unique brands and counts, ignoring blanks and normalizing case", () => {
    expect(getCatalogBrands(products).map(({ key, count }) => ({ key, count }))).toEqual([
      { key: "VEMONTES", count: 2 }, { key: "HUBISLAB", count: 2 }, { key: "NEW BRAND", count: 1 },
    ]);
    expect(getCatalogBrands([])).toEqual([]);
    expect(brandKey("  ")).toBe("");
  });
  it("filters exact brand without dropping unbranded items from All", () => {
    expect(filterByBrand(products, "hubislab").map(p => p.slug)).toEqual(["h1", "h2"]);
    expect(filterByBrand(products, "").length).toBe(6);
    expect(filterByBrand(products, "AXCNE")).toEqual([]);
    expect(brandShopUrl("new brand")).toBe("/shop?brand=NEW+BRAND");
  });
  it("uses only distinct confirmed photos of the requested brand", () => {
    expect(getBrandPhotos(products, "VEMONTES").map(p => p.slug)).toEqual(["v1"]);
    expect(getBrandPhotos(products, "HUBISLAB").map(p => p.slug)).toEqual(["h1"]);
  });
});
