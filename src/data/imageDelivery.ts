/** Generate responsive images only on the supported Shopify image CDN. */
export function productImageSrcSet(src: string): string | undefined {
  try {
    const url = new URL(src);
    if (url.hostname !== "kocosmetic.com" || !url.pathname.startsWith("/cdn/shop/")) return undefined;
    return [320, 480, 720, 960].map(width => {
      const optimized = new URL(url);
      optimized.searchParams.set("width", String(width));
      optimized.searchParams.set("format", "webp");
      return `${optimized.toString()} ${width}w`;
    }).join(", ");
  } catch {
    return undefined;
  }
}
