import { useState, type ComponentProps } from "react";
import { galleryCaption } from "@/data/galleryCaption";
import { productImageSrcSet } from "@/data/imageDelivery";
import { getProductImages } from "@/data/imageGallery";
import type { Product } from "@/data/products";

type Props = Omit<ComponentProps<"img">, "src" | "srcSet" | "onError"> & { product: Product };

/** A tile has no gallery caption. Never silently substitute a sample, pack,
 * group photo or illustration that requires an explanation. */
export default function ProductPhoto({ product, alt, fetchPriority, ...props }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = getProductImages(product).find(url =>
    !failed.includes(url) && (url === product.image ||
      (!product.isFamilyPhoto && !galleryCaption(product, url, "", "en"))));
  return <img {...props} {...{ fetchpriority: fetchPriority }} alt={alt} src={src ?? "/placeholder.svg"}
    srcSet={src ? productImageSrcSet(src) : undefined}
    onError={src ? () => setFailed(previous => [...previous, src]) : undefined} />;
}
