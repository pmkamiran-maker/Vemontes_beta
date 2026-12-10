/** Show only deliberately assigned photos of a confirmed product variant. */
export function cleanGalleryUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const images: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const url = item.trim();
    if (!url || url.length > 2048 || seen.has(url)) continue;
    if (!/^https:\/\//i.test(url) && !(url.startsWith("/") && !url.startsWith("//"))) continue;
    seen.add(url);
    images.push(url);
    if (images.length === 12) break;
  }
  return images;
}

export function getProductImages(product: { image: string; gallery?: string[] }): string[] {
  const main = cleanGalleryUrls([product.image])[0];
  const gallery = cleanGalleryUrls(product.gallery).filter(url => url !== main);
  return main ? [main, ...gallery] : gallery;
}
