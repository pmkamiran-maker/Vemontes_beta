import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/i18n";
import { getProductName, products } from "@/data/products";
import { getProductImages } from "@/data/imageGallery";
import { CatalogProvider } from "@/context/CatalogContext";
import Index from "@/pages/Index";
import Shop from "@/pages/Shop";
import ProductDetail from "@/pages/ProductDetail";
import BeautyRecommender from "@/components/BeautyRecommender";
import ProductPhoto from "@/components/ProductPhoto";

const { loadRows, suggest } = vi.hoisted(() => ({ loadRows: vi.fn(), suggest: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select: () => ({ order: () => ({ abortSignal: loadRows }) }) }),
    functions: { invoke: suggest }, rpc: suggest,
  },
}));
vi.mock("@/context/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("@/components/CustomerReviews", () => ({ default: () => null }));

const rows = products.map((p, sort_order) => ({
  slug: p.slug, name_ru: p.nameRu ?? p.name, name_tm: p.name, name_en: p.nameEn ?? p.name,
  category: p.category, price: p.price, original_price: null, price_needs_review: p.priceNeedsReview,
  brand: /^imported-(axcne|hyccine|exogar)-/.test(p.slug) ? "VEMONTES" : "HUBISLAB",
  image_key: p.image, image_gallery: p.gallery, image_kind: p.imageKind, sort_order,
  description_tm: p.description, description_ru: p.descriptionRu, description_en: p.descriptionEn,
  care_details: p.care,
}));
const productPath = (slug: string) => "/product/" + slug;
function page(path: string) {
  return render(<LanguageProvider><CatalogProvider><MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/shop" element={<Shop />} />
      <Route path="/suggest" element={<BeautyRecommender />} />
      <Route path="/product/:slug" element={<ProductDetail />} />
    </Routes>
  </MemoryRouter></CatalogProvider></LanguageProvider>);
}
beforeEach(() => {
  localStorage.setItem("lumiere-language", "ru");
  loadRows.mockResolvedValue({ data: rows, error: null });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  localStorage.removeItem("lumiere-language");
});

describe("Product navigation", () => {
  it("exposes a unique product route for every listing, including samples", async () => {
    const { container } = page("/shop");
    await waitFor(() => expect(container.querySelectorAll(".catalog-grid a")).toHaveLength(rows.length));
    const urls = Array.from(container.querySelectorAll(".catalog-grid a"), link => link.getAttribute("href"));
    expect(new Set(urls).size).toBe(135);
    expect(urls).toEqual(rows.map(r => productPath(r.slug)));
  });

  it("opens all 135 direct links with the right product, price state and photos", async () => {
    for (const p of products) {
      const { container, unmount } = page(productPath(p.slug));
      const heading = await screen.findByRole("heading", {level: 1});
      expect(heading.textContent, p.slug).toBe(getProductName(p, "ru"));
      expect(container.querySelector("img")?.getAttribute("src"), p.slug).toBe(p.image);
      expect(container.querySelectorAll("button[aria-pressed] img"), p.slug).toHaveLength(getProductImages(p).length);
      if (p.priceNeedsReview) expect(container.querySelector("button[disabled]")?.textContent).toBe("Цена уточняется");
      unmount();
    }
  }, 45000);

  it("keeps the product URL through a network error and reloads in place", async () => {
    loadRows.mockRejectedValueOnce(new Error("offline"));
    page(productPath(products[0].slug));
    fireEvent.click(await screen.findByText("Попробовать снова"));
    expect((await screen.findByRole("heading", {level: 1})).textContent).toBe(rows[0].name_ru);
    expect(loadRows).toHaveBeenCalledTimes(2);
  });

  it("distinguishes a missing product from a network issue", async () => {
    page("/product/unknown");
    expect(await screen.findByText("Товар не найден")).toBeVisible();
    expect(screen.queryByText("Попробовать снова")).toBeNull();
    expect(document.querySelector('a[href="/shop"]')).toBeTruthy();
  });

  it("opens individual products on brand banners and keeps links to the brand", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const { container } = page("/");
    await waitFor(() => expect(container.querySelectorAll(".home-brand-photos a")).toHaveLength(6));
    expect(container.querySelectorAll('.home-brand-mark[href^="/shop?brand="]')).toHaveLength(2);
    for (const img of container.querySelectorAll<HTMLImageElement>(".home-brand-photos img")) {
      const row = rows.find(r => r.image_key === img.getAttribute("src"))!;
      expect(img.closest("a")?.getAttribute("href")).toBe(productPath(row.slug));
    }
    const first = container.querySelector<HTMLImageElement>(".home-brand-photos img")!;
    const name = first.alt;
    fireEvent.click(first);
    expect((await screen.findByRole("heading", {level: 1})).textContent).toBe(name);
  });

  it("lets a shopper open a recommendation without adding it to the cart", async () => {
    const p = rows[0];
    suggest.mockResolvedValueOnce({data:{recommendations:[{slug:p.slug, reason:"Match"}],summary:"OK"}});
    const { container } = page("/suggest");
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(container.querySelectorAll("article a")).toHaveLength(2));
    for (const a of container.querySelectorAll("article a")) expect(a.getAttribute("href")).toBe(productPath(p.slug));
    fireEvent.click(container.querySelector("article img")!);
    expect((await screen.findByRole("heading", {level: 1})).textContent).toBe(p.name_ru);
  });

  it("skips a failed image in the carousel and never cycles on an unavailable placeholder", async () => {
    const p = products[0];
    const { container } = page(productPath(p.slug));
    await screen.findByRole("heading", {level: 1});
    for (const url of getProductImages(p)) {
      expect(container.querySelector("img")?.getAttribute("src")).toBe(url);
      fireEvent.error(container.querySelector("img")!);
    }
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/placeholder.svg");
  });

  it("does not use a group picture as an unlabelled cover", () => {
    const p = products.find(item => item.slug.endsWith("-2"))!;
    const { container } = render(<ProductPhoto product={p} alt="ampoule" />);
    const image = container.querySelector("img")!;
    fireEvent.error(image);
    expect(image.getAttribute("src")).toMatch(/bottle-2\.webp$/);
  });
});
