import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { products, getProductName } from "@/data/products";
import { getProductImages } from "@/data/imageGallery";
import { isCatalogImage } from "@/data/catalogImages";
import { galleryCaption, photoNote } from "@/data/galleryCaption";

describe("Variant and gallery checks", () => {
  const byId = (id: number) => products.find(p => p.slug.endsWith(`-${id}`))!;
  it("resolves local images, keeps the main image unique and supplies guide content", () => {
    for (const product of products) {
      expect(isCatalogImage(product.image), product.slug).toBe(true);
      const urls = getProductImages(product);
      expect(urls).toHaveLength(1 + (product.gallery?.length ?? 0));
      for (const url of urls) {
        if (url.startsWith("/")) expect(existsSync("public" + url), url).toBe(true);
      }
      if (urls.length === 1) {
        for (const language of ["ru", "tm", "en"] as const) {
          expect(product.care?.locales[language].steps.length).toBeGreaterThan(0);
        }
      }
    }
    expect(isCatalogImage("/media/catalog-202612/../other.html")).toBe(false);
    expect(isCatalogImage("//example.com/a.jpg")).toBe(false);
  });
  it("keeps all large HUBISLAB packages distinct from their smaller counterparts", () => {
    for (const [small, large] of [[7,12],[8,13],[9,14],[10,15],[11,16],[18,20],[37,49],[42,52],[102,51],
      [68,75],[69,76],[70,77],[71,78],[119,72],[120,73],[121,74],[126,127],[133,134]]) {
      expect(byId(small).image).not.toEqual(byId(large).image);
      expect(byId(large).imageKind).toBe("product");
    }
    expect(byId(21).image).toMatch(/pcg-top2/);
  });
  it("labels full-size photos, group photos and Instagram shots in all three languages", () => {
    const sample = byId(27);
    expect(photoNote(sample, sample.image)).toBe("sample");
    const pack = byId(22);
    expect(photoNote(pack, pack.image)).toBe("illustration");
    for (const item of [sample, pack, byId(111), byId(112), byId(90)]) {
      for (const language of ["ru", "tm", "en"] as const) {
        expect(galleryCaption(item, item.image, getProductName(item, language), language)).toBeTruthy();
      }
    }
    expect(galleryCaption(byId(111), byId(111).gallery![0], "AXCNE", "ru")).toContain("На фото несколько средств");
    expect(byId(97).descriptionRu).toContain("10 масок");
    expect(byId(98).descriptionRu).toContain("5 масок");
  });
});
