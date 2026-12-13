import type { Language } from "@/i18n";

/** Group photos must not imply that every pictured item is included. */
export const instagramGalleryPhotos: Readonly<Record<string, { kind: "group" }>> = {
  "/media/instagram/De2fSc9uoRx-01.jpg": { kind: "group" },
  "/media/instagram/Df0WuaWkXFx-02.jpg": { kind: "group" },
};

export function getInstagramGalleryCaption(url: string, productName: string, language: Language): string | undefined {
  if (instagramGalleryPhotos[url]?.kind !== "group") return undefined;
  if (language === "ru") return `На фото несколько средств. В этой карточке — ${productName}.`;
  if (language === "en") return `The photo shows several products. This product page is for ${productName}.`;
  return `Suratda birnäçe önüm bar. Bu sahypadaky önüm: ${productName}.`;
}
