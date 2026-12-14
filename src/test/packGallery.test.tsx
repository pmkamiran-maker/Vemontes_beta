import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { LanguageProvider, type Language } from "@/i18n";
import ProductGallery from "@/components/ProductGallery";
import { products, getProductName } from "@/data/products";
import { getProductImages } from "@/data/imageGallery";
import { galleryCaption, photoNote } from "@/data/galleryCaption";

const byId = (id: number) => products.find(p => p.slug.endsWith(`-${id}`))!;
const packs = [32, 34, 99, 110, 117, 131];
afterEach(() => {
  cleanup();
  localStorage.removeItem("lumiere-language");
});

describe("Catalogue packaging and gallery provenance", () => {
  it("has distinct media on each listing and keeps the small pack shots scoped to the right variant", () => {
    expect(products).toHaveLength(135);
    for (const p of products) {
      const images = getProductImages(p);
      expect(images.length, p.slug).toBeGreaterThan(1);
      expect(new Set(images).size).toBe(images.length);
    }
    for (const id of packs) {
      const p = byId(id);
      expect(photoNote(p, p.gallery![0])).toBe("pack");
      expect(p.gallery![0]).toMatch(new RegExp(`/pack-${id}\\.webp$`));
      expect(photoNote(p, p.image)).not.toBe("pack");
    }
  });
  it("distinguishes the 15 ml leave-on gel from the face wash and separates generated imagery", () => {
    const gel = byId(19);
    expect(gel.image).toMatch(/ac-05-1\.webp$/);
    expect(gel.care?.concerns).toContain("blemishes");
    expect(gel.care?.concerns).not.toContain("cleansing");
    expect(photoNote(gel, gel.gallery![0])).toBe("group");
    expect(photoNote(byId(123), byId(123).gallery![0])).toBe("archive");
    expect(photoNote(byId(123), byId(123).gallery![1])).toBe("generated");
    expect(byId(123).image).toBe("/media/catalog-gallery/123.jpg");
    expect(byId(117).descriptionRu).toContain("PA++++");
  });
  for (const lang of ["ru","en","tm"] as Language[]) {
    it(`shows pack amounts, zoom, keyboard navigation and disclosure in ${lang}`, () => {
      localStorage.setItem("lumiere-language", lang);
      const p = byId(110);
      const amount = getProductName(p, lang).split(" · ")[1];
      expect(amount).toMatch(/2 × 30 . \+ 28 × 2 /);
      render(<LanguageProvider><ProductGallery product={p} /></LanguageProvider>);
      fireEvent.click(screen.getByRole("button", { name: /^(Упаковка|Packaging|Gaplama) 2$/ }));
      expect(screen.getByText(amount)).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: /^(Упаковка|Packaging|Gaplama)$/ }));
      expect(within(screen.getByRole("dialog")).getByText(amount)).toBeVisible();
      fireEvent.keyDown(document, {key:"ArrowLeft"});
      expect(within(screen.getByRole("dialog")).queryByText(amount)).toBeNull();
      fireEvent.keyDown(document, {key:"Escape"});
      expect(screen.queryByRole("dialog")).toBeNull();
      const uv = byId(123);
      expect(galleryCaption(uv, uv.gallery![1], getProductName(uv, lang), lang)).toMatch(/ИИ|AI-generated|emeli aň/);
    });
  }
});
