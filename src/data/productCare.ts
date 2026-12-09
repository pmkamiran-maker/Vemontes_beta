import { z } from "zod";
import type { Language } from "@/i18n";
import type { Product } from "./products";
import hubislabProfiles from "./care/hubislab.json";
import vemontesProfiles from "./care/vemontes.json";

export const skinTypeOptions = [
  { key: "normal", ru: "Нормальная", en: "Normal", tm: "Kadaly" },
  { key: "dry", ru: "Сухая", en: "Dry", tm: "Gury" },
  { key: "oily", ru: "Жирная", en: "Oily", tm: "Ýagly" },
  { key: "combination", ru: "Комбинированная", en: "Combination", tm: "Garyşyk" },
  { key: "sensitive", ru: "Чувствительная", en: "Sensitive", tm: "Duýgur" },
] as const;

export const concernOptions = [
  { key: "hydration", ru: "Увлажнение", en: "Hydration", tm: "Çyglandyrmak" },
  { key: "barrier", ru: "Защитный барьер", en: "Skin barrier", tm: "Deriniň gorag gatlagy" },
  { key: "blemishes", ru: "Несовершенства", en: "Blemishes", tm: "Deri kemçilikleri" },
  { key: "oil-control", ru: "Жирный блеск", en: "Oil control", tm: "Ýagly öwüşgin" },
  { key: "pores", ru: "Уход за порами", en: "Pore care", tm: "Öýjükleriň idegi" },
  { key: "brightening", ru: "Ровный тон и сияние", en: "Even tone & radiance", tm: "Deň reňk we öwüşgin" },
  { key: "firmness", ru: "Упругость", en: "Firmness", tm: "Çeýelik" },
  { key: "soothing", ru: "Успокаивающий уход", en: "Soothing care", tm: "Köşeşdiriji ideg" },
  { key: "cleansing", ru: "Очищение", en: "Cleansing", tm: "Arassalamak" },
  { key: "exfoliation", ru: "Отшелушивание", en: "Exfoliation", tm: "Öli öýjükleri aýyrmak" },
  { key: "sun-protection", ru: "Защита от солнца", en: "Sun protection", tm: "Günden gorag" },
  { key: "makeup", ru: "Макияж", en: "Makeup", tm: "Makýaž" },
  { key: "body-care", ru: "Уход за телом", en: "Body care", tm: "Beden idegi" },
] as const;

export const careTypeOptions = [
  { key: "home", ru: "Домашний уход", en: "Home care", tm: "Öý şertinde ideg" },
  { key: "professional", ru: "Профессиональный уход", en: "Professional care", tm: "Hünärmen idegi" },
  { key: "accessory", ru: "Аксессуары", en: "Accessories", tm: "Aksesuarlar" },
  { key: "kit", ru: "Наборы", en: "Kits", tm: "Toplumlar" },
  { key: "unconfirmed", ru: "Формат уточняется", en: "Use to be confirmed", tm: "Ulanylyşy anyklanýar" },
] as const;

const localTextSchema = z.object({
  description: z.string().min(1),
  benefits: z.array(z.string().min(1)),
  steps: z.array(z.string().min(1)),
  frequency: z.string().optional(),
  precautions: z.array(z.string().min(1)),
});

export const productCareSchema = z.object({
  schemaVersion: z.literal(1),
  skinTypes: z.array(z.enum(["all", "normal", "dry", "oily", "combination", "sensitive"])),
  concerns: z.array(z.enum(["hydration", "barrier", "blemishes", "oil-control", "pores", "brightening", "firmness", "soothing", "cleansing", "exfoliation", "sun-protection", "makeup", "body-care"])),
  careType: z.enum(["home", "professional", "accessory", "kit", "unconfirmed"]),
  verification: z.enum(["verified", "partial"]),
  locales: z.object({ ru: localTextSchema, en: localTextSchema, tm: localTextSchema }),
  sources: z.array(z.object({ url: z.string().url().startsWith("https://"), title: z.string().min(1) })),
});

export type ProductCare = z.infer<typeof productCareSchema>;
export type SkinType = typeof skinTypeOptions[number]["key"];
export type Concern = typeof concernOptions[number]["key"];
export type CareType = typeof careTypeOptions[number]["key"];
export interface CareFilters { skin: SkinType[]; concern: Concern[]; use: CareType | "" }

export function parseProductCare(value: unknown): ProductCare | undefined {
  const result = productCareSchema.safeParse(value);
  return result.success ? result.data : undefined;
}

/** Validate admin edits before saving, so invalid fields never silently fall back. */
export function careForSave(product: Product): ProductCare | undefined {
  if (!product.care) return undefined;
  const descriptions = { ru: product.descriptionRu ?? product.description, en: product.descriptionEn ?? product.description, tm: product.description };
  if (Object.values(descriptions).some(value => !value.trim())) throw new Error("Заполните описание на RU, EN и TM перед сохранением сведений об уходе.");
  const cleanLines = (values: string[]) => values.map(value => value.trim()).filter(Boolean);
  const locale = (language: Language) => ({
    ...product.care!.locales[language],
    description: descriptions[language].trim(),
    benefits: cleanLines(product.care!.locales[language].benefits),
    steps: cleanLines(product.care!.locales[language].steps),
    precautions: cleanLines(product.care!.locales[language].precautions),
    frequency: product.care!.locales[language].frequency?.trim() || undefined,
  });
  const result = productCareSchema.safeParse({ ...product.care, locales: { ru: locale("ru"), en: locale("en"), tm: locale("tm") } });
  if (!result.success) throw new Error("Не удалось сохранить сведения об уходе. Проверьте тип кожи, назначение и текст инструкции.");
  return result.data;
}

const careBySlug = new Map<string, ProductCare>();
for (const profile of [...hubislabProfiles, ...vemontesProfiles]) {
  const care = parseProductCare(profile.care);
  if (care) for (const slug of profile.slugs) careBySlug.set(slug, care);
}
export const getStaticProductCare = (slug: string) => careBySlug.get(slug);

export function getSkinTypeLabel(key: string, language: Language) {
  if (key === "all") return { ru: "Все типы кожи", en: "All skin types", tm: "Ähli deri görnüşleri" }[language];
  return skinTypeOptions.find(option => option.key === key)?.[language] ?? key;
}
export const getConcernLabel = (key: string, language: Language) => concernOptions.find(option => option.key === key)?.[language] ?? key;
export const getCareTypeLabel = (key: string, language: Language) => careTypeOptions.find(option => option.key === key)?.[language] ?? key;

export function readCareFilters(params: URLSearchParams): CareFilters {
  const read = <T extends string>(name: string, allowed: readonly { key: T }[]) => {
    const values = params.getAll(name).flatMap(value => value.split(","));
    return allowed.filter(option => values.includes(option.key)).map(option => option.key);
  };
  return {
    skin: read("skin", skinTypeOptions),
    concern: read("concern", concernOptions),
    use: careTypeOptions.find(option => option.key === params.get("use"))?.key ?? "",
  };
}

// Multiple values within a group are alternatives. Different groups intersect.
export function matchesCareFilters(product: Product, filters: CareFilters) {
  const care = product.care;
  if (filters.skin.length && !care?.skinTypes.includes("all") && !filters.skin.some(skin => care?.skinTypes.includes(skin))) return false;
  if (filters.concern.length && !filters.concern.some(concern => care?.concerns.includes(concern))) return false;
  return !filters.use || care?.careType === filters.use;
}

export function matchesProductSearch(product: Product, query: string, language: Language) {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const searchable = [product.name, product.nameRu, product.nameEn, product.brand, product.productType,
    product.description, product.descriptionRu, product.descriptionEn,
    ...(product.care?.concerns.map(key => getConcernLabel(key, language)) ?? []),
    ...(product.care?.skinTypes.map(key => getSkinTypeLabel(key, language)) ?? []),
  ].filter(Boolean).join(" ").toLocaleLowerCase();
  return words.every(word => searchable.includes(word));
}
