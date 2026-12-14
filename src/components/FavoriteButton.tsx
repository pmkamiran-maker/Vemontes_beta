import { Heart } from "lucide-react";
import { getProductName, type Product } from "@/data/products";
import { useFavorites } from "@/context/FavoritesContext";
import { useLanguage } from "@/i18n";
import { textFor } from "@/lib/commerce";

export default function FavoriteButton({ product }: { product: Product }) {
  const { slugs, toggle } = useFavorites();
  const { language } = useLanguage();
  const selected = slugs.includes(product.slug);
  const label = textFor(language, "В избранное", "Save to favorites", "Halanlaryma goş");
  return <button type="button" className="vm-like" aria-pressed={selected}
    aria-label={label + " · " + getProductName(product, language)} onClick={() => toggle(product.slug)}>
    <Heart size={19} strokeWidth={1.6} fill={selected ? "currentColor" : "none"} aria-hidden="true" />
  </button>;
}
