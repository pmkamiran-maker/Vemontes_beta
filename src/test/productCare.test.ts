import { describe, expect, it } from "vitest";
import { importedCatalog } from "@/data/catalogImport";
import hubislabProfiles from "@/data/care/hubislab.json";
import vemontesProfiles from "@/data/care/vemontes.json";
import {
  careForSave,
  getStaticProductCare,
  matchesCareFilters,
  parseProductCare,
  productCareSchema,
  readCareFilters,
  type CareFilters,
  type ProductCare,
} from "@/data/productCare";
import type { Product } from "@/data/products";

const profiles = [...hubislabProfiles, ...vemontesProfiles];
const languages = ["ru", "en", "tm"] as const;
const noFilters: CareFilters = { skin: [], concern: [], use: "" };

function makeCare(overrides: Partial<ProductCare> = {}): ProductCare {
  return {
    schemaVersion: 1,
    skinTypes: ["dry"],
    concerns: ["hydration"],
    careType: "home",
    verification: "verified",
    locales: {
      ru: { description: "Описание", benefits: ["Увлажнение"], steps: ["Нанесите по инструкции."], precautions: [] },
      en: { description: "Description", benefits: ["Hydration"], steps: ["Apply as labelled."], precautions: [] },
      tm: { description: "Düşündiriş", benefits: ["Çyglylyk"], steps: ["Görkezmä görä çalyň."], precautions: [] },
    },
    sources: [{ url: "https://example.com/product", title: "Product instructions" }],
    ...overrides,
  };
}

function makeProduct(care: ProductCare | undefined = makeCare()): Product {
  return {
    slug: "test-product", name: "Test product", price: 100, image: "/test.webp", category: "skincare",
    description: "Täze düşündiriş", descriptionRu: "Новое описание", descriptionEn: "Updated description", care,
  };
}

function catalogCare(row: number) {
  const product = importedCatalog.find(item => item.slug.endsWith(`-${row}`));
  expect(product, `Missing existing catalog row ${row}`).toBeDefined();
  const care = getStaticProductCare(product!.slug);
  expect(care, `Missing care profile for ${product!.slug}`).toBeDefined();
  return care!;
}

describe("catalog care coverage and editorial safeguards", () => {
  it("maps each of the 135 catalog SKUs exactly once, with no orphan profiles", () => {
    const catalogSlugs = importedCatalog.map(product => product.slug);
    const careSlugs = profiles.flatMap(profile => profile.slugs);
    expect(catalogSlugs).toHaveLength(135);
    expect(new Set(careSlugs).size).toBe(careSlugs.length);
    expect([...careSlugs].sort()).toEqual([...catalogSlugs].sort());
    for (const slug of catalogSlugs) {
      expect(getStaticProductCare(slug), `Care must not silently fail validation for ${slug}`).toBeDefined();
    }
  });

  it("validates every profile and supplies readable descriptions and instructions in all three languages", () => {
    for (const profile of profiles) {
      expect(profile.slugs.length).toBeGreaterThan(0);
      const result = productCareSchema.safeParse(profile.care);
      expect(result.success, `${profile.slugs[0]}: ${result.success ? "" : result.error.message}`).toBe(true);
      for (const language of languages) {
        const text = profile.care.locales[language];
        expect(text.description.trim(), `${profile.slugs[0]}: empty ${language} description`).not.toBe("");
        expect(text.steps.length, `${profile.slugs[0]}: missing ${language} application guidance`).toBeGreaterThan(0);
        for (const line of [...text.steps, ...text.benefits, ...text.precautions]) {
          expect(line.trim(), `${profile.slugs[0]}: blank ${language} line`).not.toBe("");
        }
      }
      if (profile.care.verification === "verified") {
        expect(profile.care.sources.length, `${profile.slugs[0]}: verified claims require sources`).toBeGreaterThan(0);
        for (const source of profile.care.sources) {
          expect(new URL(source.url).protocol).toBe("https:");
          expect(source.title.trim()).not.toBe("");
        }
      }
    }
  });

  it("keeps dry Normalizing Pads classified as accessories, not moisturizing skincare", () => {
    const care = catalogCare(128);
    expect(care.careType).toBe("accessory");
    expect(care.skinTypes).toEqual([]);
    expect(care.concerns).not.toContain("hydration");
    expect(matchesCareFilters(makeProduct(care), { ...noFilters, concern: ["hydration"] })).toBe(false);
  });

  it("keeps the professional peels and neutralizers out of the home-care filter", () => {
    for (const row of [53, 54, 55, 111, 112, 113, 114]) {
      const care = catalogCare(row);
      expect(care.careType, `Professional protocol required for row ${row}`).toBe("professional");
      expect(matchesCareFilters(makeProduct(care), { ...noFilters, use: "home" })).toBe(false);
      expect(matchesCareFilters(makeProduct(care), { ...noFilters, use: "professional" })).toBe(true);
    }
  });

  it("does not present Post Rays moisturizers as sunscreen", () => {
    for (const row of [119, 120, 121]) {
      expect(catalogCare(row).concerns).not.toContain("sun-protection");
    }
    expect(catalogCare(122).concerns).toContain("sun-protection");
  });
});

describe("care filter behavior", () => {
  it("uses alternatives within a group and requires different groups to intersect", () => {
    const product = makeProduct(makeCare({ skinTypes: ["dry"], concerns: ["hydration"], careType: "home" }));
    const filters: CareFilters = { skin: ["dry", "oily"], concern: ["barrier", "hydration"], use: "home" };
    expect(matchesCareFilters(product, filters)).toBe(true);
    expect(matchesCareFilters(product, { ...filters, skin: ["oily", "combination"] })).toBe(false);
    expect(matchesCareFilters(product, { ...filters, concern: ["brightening", "firmness"] })).toBe(false);
    expect(matchesCareFilters(product, { ...filters, use: "professional" })).toBe(false);
  });

  it("includes confirmed all-skin products but does not infer suitability for unclassified products", () => {
    const allSkin = makeProduct(makeCare({ skinTypes: ["all"] }));
    for (const skin of ["normal", "dry", "oily", "combination", "sensitive"] as const) {
      expect(matchesCareFilters(allSkin, { ...noFilters, skin: [skin] })).toBe(true);
    }
    const unknownSkin = makeProduct(makeCare({ skinTypes: [] }));
    expect(matchesCareFilters(unknownSkin, { ...noFilters, skin: ["dry"] })).toBe(false);
    expect(matchesCareFilters(unknownSkin, { ...noFilters, concern: ["hydration"] })).toBe(true);
    expect(matchesCareFilters(unknownSkin, noFilters)).toBe(true);
    const noCare = { ...makeProduct(), care: undefined };
    expect(matchesCareFilters(noCare, noFilters)).toBe(true);
    expect(matchesCareFilters(noCare, { ...noFilters, skin: ["dry"] })).toBe(false);
    expect(matchesCareFilters(noCare, { ...noFilters, concern: ["hydration"] })).toBe(false);
    expect(matchesCareFilters(noCare, { ...noFilters, use: "home" })).toBe(false);
  });

  it("reads repeated and comma-separated URL values while ignoring unknowns and duplicates", () => {
    const parsed = readCareFilters(new URLSearchParams(
      "skin=dry,oily&skin=dry,invalid&concern=hydration&concern=barrier,hydration,unknown&use=professional",
    ));
    expect(new Set(parsed.skin)).toEqual(new Set(["dry", "oily"]));
    expect(parsed.skin).toHaveLength(2);
    expect(new Set(parsed.concern)).toEqual(new Set(["hydration", "barrier"]));
    expect(parsed.concern).toHaveLength(2);
    expect(parsed.use).toBe("professional");
    expect(readCareFilters(new URLSearchParams("skin=all,invalid&concern=unknown&use=unknown"))).toEqual(noFilters);
    expect(readCareFilters(new URLSearchParams())).toEqual(noFilters);
  });
});

describe("care payload validation and admin saves", () => {
  it("rejects malformed care data instead of treating it as verified content", () => {
    expect(parseProductCare(null)).toBeUndefined();
    expect(parseProductCare({ ...makeCare(), schemaVersion: 99 })).toBeUndefined();
    expect(parseProductCare({ ...makeCare(), skinTypes: ["invented-type"] })).toBeUndefined();
    expect(parseProductCare({ ...makeCare(), sources: [{ url: "javascript:alert(1)", title: "Bad URL" }] })).toBeUndefined();
    expect(parseProductCare(makeCare())).toBeDefined();
  });

  it.each(["description", "descriptionRu", "descriptionEn"] as const)(
    "rejects a blank %s before saving multilingual care",
    field => expect(() => careForSave({ ...makeProduct(), [field]: " \n " })).toThrow(),
  );

  it("synchronizes edited descriptions, trims instructions, and removes blank lines without mutating the editor state", () => {
    const product = makeProduct();
    product.description = "  Täze düşündiriş  ";
    product.descriptionRu = "  Новое описание  ";
    product.descriptionEn = "  Updated description  ";
    for (const language of languages) {
      product.care!.locales[language] = {
        description: "Stale description",
        benefits: ["  Benefit  ", "", "  "],
        steps: ["  First step  ", "", " \n ", " Second step "],
        precautions: ["", "  Precaution  "],
        frequency: "   ",
      };
    }
    const before = JSON.stringify(product);
    const saved = careForSave(product)!;
    expect(saved.locales.ru.description).toBe("Новое описание");
    expect(saved.locales.en.description).toBe("Updated description");
    expect(saved.locales.tm.description).toBe("Täze düşündiriş");
    for (const language of languages) {
      expect(saved.locales[language].benefits).toEqual(["Benefit"]);
      expect(saved.locales[language].steps).toEqual(["First step", "Second step"]);
      expect(saved.locales[language].precautions).toEqual(["Precaution"]);
      expect(saved.locales[language].frequency).toBeUndefined();
    }
    expect(JSON.stringify(product)).toBe(before);
  });

  it("rejects invalid editor metadata and preserves records without care", () => {
    const product = makeProduct();
    product.care = { ...product.care!, concerns: ["unsupported"] } as unknown as ProductCare;
    expect(() => careForSave(product)).toThrow();
    expect(careForSave({ ...makeProduct(), care: undefined })).toBeUndefined();
  });
});
