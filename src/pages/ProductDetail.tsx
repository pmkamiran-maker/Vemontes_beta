import { money, priceLabel, textFor } from "@/lib/commerce";
import { productTypeLabel } from "@/data/productTypes";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { getCategoryLabel, getProductDescription, getProductName, getProductAvailability } from "@/data/products";
import { useLanguage } from "@/i18n";
import { useCatalog } from "@/context/CatalogContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/hooks/use-toast";
import QuantitySelector from "@/components/QuantitySelector";
import ProductCard from "@/components/ProductCard";
import ProductCareDetails from "@/components/ProductCareDetails";
import { getCareTypeLabel, getConcernLabel } from "@/data/productCare";
import ProductGallery from "@/components/ProductGallery";
import FavoriteButton from "@/components/FavoriteButton";
import CustomerReviews from "@/components/CustomerReviews";

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  return <ProductPage key={slug} slug={slug} />;
}

function ProductPage({ slug }: { slug?: string }) {
  const { products, isLoading, error, reload } = useCatalog();
  const product = products.find(candidate => candidate.slug === slug);
  const { addItem } = useCart();
  const { toast } = useToast();
  const { language, t } = useLanguage();
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    const failed = Boolean(error) || products.length === 0;
    const message = isLoading
      ? textFor(language, "Загружаем товар…", "Loading product…", "Önüm ýüklenýär…")
      : failed
        ? textFor(language, "Не удалось загрузить товар", "Couldn’t load this product", "Önümi ýükläp bolmady")
        : textFor(language, "Товар не найден", "Product not found", "Önüm tapylmady");
    return <section className="mx-auto max-w-xl px-6 py-24 text-center" aria-busy={isLoading}>
      <h1 role="status" className="font-display text-3xl">{message}</h1>
      {!isLoading && <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
        {failed && <button type="button" onClick={() => void reload()} className="bg-primary px-6 py-3 text-primary-foreground">
          {textFor(language, "Попробовать снова", "Try again", "Täzeden synanyş")}
        </button>}
        <Link to="/shop" className="underline underline-offset-4">{t("shop")}</Link>
      </div>}
    </section>;
  }

  const related = products.filter(candidate => candidate.slug !== product.slug && candidate.badge !== "sold-out" && candidate.care?.careType !== "professional")
    .sort((a, b) => {
      const score = (candidate: typeof product) => (candidate.brand === product.brand ? 1 : 0) + (candidate.care?.concerns.filter(concern => product.care?.concerns.includes(concern)).length ?? 0) * 2;
      return score(b) - score(a);
    }).slice(0, 3);
  const localizedName = getProductName(product, language);
  const isSoldOut = product.badge === "sold-out";
  const needsReview = product.priceNeedsReview;

  const handleAddToCart = () => {
    if (isSoldOut || needsReview) return;

    addItem({ slug: product.slug, name: localizedName, price: product.price, image: product.image }, quantity);
    toast({ title: language === "ru" ? "Добавлено в корзину" : language === "en" ? "Added to cart" : "Sebede goşuldy", description: language === "ru" ? `${quantity} шт. «${localizedName}» добавлено в корзину.` : language === "en" ? `${quantity} × ${localizedName} added to your cart.` : `${quantity} sany ${localizedName} sebediňize goşuldy.` });
    setQuantity(1);
  };

  return (
    <>
      <section className="px-6 pb-24 pt-8 md:px-10 md:pb-32">
        <div className="mx-auto max-w-[1400px]">
          <nav className="mb-8 flex items-center gap-3 text-[10px] uppercase tracking-[0.13em] text-muted-foreground" aria-label="Önüm ýoly">
            <Link to="/shop" className="inline-flex items-center gap-2 transition-opacity hover:opacity-60"><ArrowLeft className="h-3.5 w-3.5" /> {t("shop")}</Link>
            <span>/</span><span>{(productTypeLabel(product.productType, language) ?? getCategoryLabel(product.category, language))}</span>
          </nav>
          <div className="grid items-start gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:gap-20">
            <ProductGallery product={product} />
            <div className="lg:sticky lg:top-[104px] lg:border-t lg:border-foreground lg:pt-6">
              <p className="mb-5 text-[10px] font-medium uppercase tracking-[0.22em] text-accent">{[(productTypeLabel(product.productType, language) ?? getCategoryLabel(product.category, language)), product.brand].filter(Boolean).join(" · ")}</p>
              <div className="vm-item-title">
                <h1 className="text-balance font-display text-3xl font-medium leading-tight tracking-tight text-foreground md:text-4xl">{getProductName(product, language)}</h1>
                <FavoriteButton product={product} />
              </div>
              <div className="mt-7 flex items-center gap-4">
                <p className="text-lg font-medium text-foreground">{priceLabel(product, language)}</p>
                {product.originalPrice && <p className="text-sm text-muted-foreground line-through">{money(product.originalPrice)}</p>}
              </div>
              {product.availability && <p className="mt-3 text-xs text-accent">{getProductAvailability(product, language)}</p>}
              <p className="my-8 border-t border-border pt-8 text-sm leading-7 text-muted-foreground">{getProductDescription(product, language)}</p>
              {product.care && <div className="product-care-summary">
                {product.care.concerns.slice(0, 3).map(key => <Link key={key} to={`/shop?concern=${key}`} className="care-tag">{getConcernLabel(key, language)}</Link>)}
                {product.care.careType === "professional" && <span className="care-professional-label">{getCareTypeLabel("professional", language)}</span>}
                <a href="#product-care-guide" className="product-care-jump">{textFor(language, "Как применять ↓", "How to use ↓", "Ulanylyşy ↓")}</a>
              </div>}

              <dl className="mb-8 space-y-3 border-y border-border py-5 text-sm"><div className="flex justify-between gap-6"><dt>{textFor(language,"Бренд","Brand","Marka")}</dt><dd>{product.brand || "—"}</dd></div><div className="flex justify-between gap-6"><dt>{textFor(language,"Тип","Type","Görnüş")}</dt><dd>{productTypeLabel(product.productType,language) || "—"}</dd></div></dl>
              {!isSoldOut && !needsReview ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <QuantitySelector quantity={quantity} onChange={setQuantity} />
                  <button type="button" onClick={handleAddToCart} className="flex min-h-16 w-full items-center justify-center gap-4 bg-primary px-8 py-4 text-base font-semibold uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85 sm:flex-1">
                    {t("addToCart")} <Plus className="h-5 w-5 shrink-0" />
                  </button>
                </div>
              ) : (
                <button type="button" disabled className="h-12 w-full cursor-not-allowed bg-muted text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{needsReview ? textFor(language,"Цена уточняется","Price on request","Bahasy anyklanýar") : t("soldOut")}</button>
              )}

            </div>
          </div>
          <div id="product-care-guide" className="scroll-mt-28"><ProductCareDetails product={product}/></div>
          <CustomerReviews key={product.slug} mode="product" productSlug={product.slug}/>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-border bg-secondary px-6 py-20 md:px-10 md:py-28">
          <div className="mx-auto max-w-[1400px]">
            <div className="mb-12 flex items-end justify-between gap-6">
              <div><p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-accent">{language === "ru" ? "Продолжите свой ритуал" : language === "en" ? "Continue your ritual" : "Rituallyňyzy dowam etdiriň"}</p><h2 className="font-display text-4xl md:text-6xl">{language === "ru" ? "Вам также может понравиться" : language === "en" ? "You may also like" : "Şeýle hem halap bilersiňiz"}</h2></div>
              <Link to="/shop" className="hidden items-center gap-3 text-[10px] uppercase tracking-[0.15em] sm:inline-flex">{t("shop")} <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((item, index) => <ProductCard key={item.slug} product={item} index={index} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
