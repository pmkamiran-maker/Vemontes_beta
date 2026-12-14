import { Link } from "react-router-dom";
import { useFavorites } from "@/context/FavoritesContext";
import { useCatalog } from "@/context/CatalogContext";
import ProductCard from "@/components/ProductCard";
import { useLanguage } from "@/i18n";
import { textFor } from "@/lib/commerce";

export default function Favorites() {
  const { language, t } = useLanguage();
  const { products, isLoading, error, reload } = useCatalog();
  const { slugs } = useFavorites();
  const items = slugs.flatMap(slug => products.find(p => p.slug === slug) ?? []);
  return <section className="catalog-shell vm-favorites">
    <h1>{textFor(language, "Избранное", "Favorites", "Halanlarym")}</h1>
    {isLoading ? <p role="status">{textFor(language, "Загрузка…", "Loading…", "Ýüklenýär…")}</p>
      : error ? <button className="underline" onClick={() => void reload()}>{textFor(language, "Попробовать снова", "Try again", "Täzeden synanyş")}</button>
      : items.length ? <div className="catalog-grid">{items.map(product => <ProductCard product={product} key={product.slug} />)}</div>
      : <div className="mx-auto max-w-sm py-12 text-center">
        <p>{textFor(language, "Нажмите на сердечко у товара, чтобы сохранить его здесь.",
          "Tap the heart on a product to save it here.", "Önümi şu ýerde saklamak üçin ýürek nyşanyna basyň.")}</p>
        <Link className="mt-6 inline-block bg-primary px-6 py-3 text-primary-foreground" to="/shop">{t("allProducts")}</Link>
      </div>}
  </section>;
}
