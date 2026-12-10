import { money, priceLabel, textFor } from "@/lib/commerce";
import { ArrowRight, ShoppingBag, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { getCategoryLabel, getProductDescription, getProductName } from "@/data/products";
import { getConcernLabel, getSkinTypeLabel, getStaticProductCare } from "@/data/productCare";
import { productTypeLabel } from "@/data/productTypes";
import { useLanguage } from "@/i18n";
import { useCatalog } from "@/context/CatalogContext";
import QuantitySelector from "@/components/QuantitySelector";
import { productImageSrcSet } from "@/data/imageDelivery";

export default function Cart() {
  const { items, updateQuantity, removeItem } = useCart();
  const { language, t } = useLanguage();
  const { products, isLoading, error } = useCatalog();
  const currentItems = items.map(item => ({...item, price: products.find(p=>p.slug===item.slug)?.price ?? 0, image: products.find(p=>p.slug===item.slug)?.image ?? item.image}));
  const subtotal = currentItems.reduce((sum,item)=>sum+Math.round(item.price*100)*item.quantity,0)/100;
  const invalid = items.some(item=>{ const p=products.find(p=>p.slug===item.slug); return !p || p.priceNeedsReview || p.badge === "sold-out"; });
  const getItemName = (item: { slug: string; name: string }) => {
    const product = products.find(candidate => candidate.slug === item.slug);
    return product ? getProductName(product, language) : item.name;
  };

  if (items.length === 0) {
    return (
      <section className="px-6 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1400px]">
          <p className="mb-5 text-[10px] uppercase tracking-[0.22em] text-accent">{t("selectionLabel")}</p>
          <h1 className="font-display text-3xl leading-none md:text-5xl">{t("basket")}</h1>
          <div className="mt-16 flex flex-col items-center border-y border-border px-6 py-20 text-center">
            <ShoppingBag className="mb-6 h-8 w-8 text-muted-foreground" strokeWidth={1.2} />
            <h2 className="font-display text-4xl">{t("emptyCart")}</h2>
            <p className="mb-8 mt-4 max-w-md text-sm leading-7 text-muted-foreground">{t("emptyCartText")}</p>
            <Link to="/shop" className="inline-flex items-center gap-4 bg-primary px-7 py-4 text-[10px] font-medium uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-85">{t("continueShopping")} <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-6 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1400px]">
        <p className="mb-5 text-[10px] uppercase tracking-[0.22em] text-accent">{t("selectionLabel")}</p>
        <h1 className="font-display text-3xl leading-none md:text-5xl">{t("basket")}</h1>
        <div className="mt-14 grid items-start gap-14 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="border-t border-border">
            {currentItems.map(item => {
              const product = products.find(candidate => candidate.slug === item.slug);
              const care = product?.care ?? getStaticProductCare(item.slug);
              const description = (product ? getProductDescription(product, language).trim() : "") || care?.locales[language].description || "";
              const skinTypes = care?.careType === "accessory" ? [] : care?.skinTypes ?? [];
              const concerns = care?.concerns.slice(0, 3) ?? [];
              const productType = product ? productTypeLabel(product.productType, language) ?? getCategoryLabel(product.category, language) : "";
              return (
                <article key={item.slug} data-cart-item={item.slug} className="grid grid-cols-[80px_minmax(0,1fr)] items-start gap-x-4 gap-y-4 border-b border-border py-7 sm:grid-cols-[144px_minmax(0,1fr)] sm:gap-x-7">
                  <Link to={`/product/${item.slug}`} className="row-start-1 aspect-[4/5] self-start bg-warm-bg sm:row-span-3"><img src={item.image} srcSet={productImageSrcSet(item.image)} sizes="(max-width: 640px) 80px, 144px" loading="lazy" decoding="async" alt={getItemName(item)} className="h-full w-full object-contain" /></Link>
                  <div className="col-start-2 row-start-1 flex min-w-0 items-start justify-between gap-3 py-1">
                    <div className="min-w-0">
                      <Link to={`/product/${item.slug}`} className="block break-words font-display text-xl leading-tight transition-opacity hover:opacity-60 sm:text-3xl">{getItemName(item)}</Link>
                      {product && <p className="mt-2 text-[9px] uppercase leading-5 tracking-[0.14em] text-muted-foreground">{[product.brand, productType].filter(Boolean).join(" · ")}</p>}
                    </div>
                    <button type="button" onClick={() => removeItem(item.slug)} className="shrink-0 p-1 text-muted-foreground transition-opacity hover:opacity-55" aria-label={t("removeProduct", { product: getItemName(item) })}><X className="h-4 w-4" /></button>
                  </div>
                  {(description || care) && <div className="col-span-2 min-w-0 space-y-3 sm:col-span-1 sm:col-start-2">
                    {description && <p className="max-w-2xl break-words text-sm leading-6 text-muted-foreground" data-testid="cart-item-description">{description}</p>}
                    {(concerns.length > 0 || care?.careType === "professional") && <div className="flex flex-wrap gap-2">
                      {care?.careType === "professional" && <span className="care-professional-label">{textFor(language, "Для специалистов", "Professional use", "Hünärmenler üçin")}</span>}
                      {concerns.map(key => <span key={key} className="rounded-full bg-secondary px-3 py-1 text-[11px] leading-4 text-foreground/80">{getConcernLabel(key, language)}</span>)}
                    </div>}
                    {skinTypes.length > 0 && <p className="text-xs leading-5 text-muted-foreground"><span className="font-medium text-foreground">{textFor(language, "Тип кожи", "Skin type", "Deri görnüşi")}: </span>{skinTypes.map(key => getSkinTypeLabel(key, language)).join(" · ")}</p>}
                    {product && <Link to={`/product/${item.slug}`} className="inline-flex items-center gap-2 text-xs font-medium text-primary underline-offset-4 hover:underline">{textFor(language, "Описание и применение", "Description & how to use", "Düşündiriş we ulanylyşy")}<ArrowRight className="h-3 w-3" /></Link>}
                  </div>}
                  <div className="col-span-2 flex min-w-0 flex-wrap items-center justify-between gap-4 pt-1 sm:col-span-1 sm:col-start-2">
                    <QuantitySelector quantity={item.quantity} onChange={q => updateQuantity(item.slug, q)} />
                    <p className="whitespace-nowrap text-sm font-medium">{product ? priceLabel({...product, price: item.price * item.quantity}, language) : "—"}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <aside className="bg-secondary p-7 md:p-9 lg:sticky lg:top-[140px]">
            <h2 className="font-display text-4xl">{t("total")}</h2>
            <div className="mt-8 space-y-4 border-y border-border py-6 text-sm">
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">{t("subtotal")}</span><span>{invalid || isLoading || error ? "—" : money(subtotal)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">{t("shipping")}</span><span className="text-xs">{textFor(language,"Согласует менеджер","Confirmed by manager","Dolandyryjy tassyklar")}</span></div>
            </div>
            <div className="my-6 flex items-baseline justify-between gap-4"><span className="text-sm">{t("subtotal")}</span><span className="font-display text-3xl">{invalid || isLoading || error ? "—" : money(subtotal)}</span></div>
            <Link to="/checkout" className="block w-full bg-primary px-6 py-4 text-center text-sm text-primary-foreground">{textFor(language,"Оформить заказ","Checkout","Sargyt et")}</Link>
            {(invalid || isLoading || error) && <p className="mt-4 text-sm text-destructive">{textFor(language,"Проверьте корзину: есть товары, недоступные для заказа, или каталог ещё не загружен.","Review your basket: some products are unavailable or the catalog is still loading.","Sebedi barlaň: käbir önümler elýeterli däl ýa-da katalog ýüklenýär.")}</p>}
            <Link to="/shop" className="mt-6 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-opacity hover:opacity-60">{t("continueShopping")} <ArrowRight className="h-3.5 w-3.5" /></Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
