import { photoNote } from "@/data/galleryCaption";
import { money, priceLabel, textFor } from "@/lib/commerce";
import { Link } from "react-router-dom";
import { getProductAvailability, getProductName, type Product } from "@/data/products";
import { useLanguage } from "@/i18n";
import { getConcernLabel } from "@/data/productCare";
import { productImageSrcSet } from "@/data/imageDelivery";

export default function ProductCard({ product }: { product: Product; index?: number }) {
  const { language, t } = useLanguage();

  const note = photoNote(product, product.image);
  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden bg-warm-bg">
        <img
          onError={e => { e.currentTarget.srcset = ""; e.currentTarget.src = "/placeholder.svg"; e.currentTarget.onerror = null; }}
          src={product.image}
          srcSet={productImageSrcSet(product.image)}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          alt={getProductName(product, language)}
          className="h-full w-full bg-white object-contain transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          loading="lazy"
          decoding="async"
          fetchPriority="low"
        />
        {(product.isFamilyPhoto || product.imageKind === "pending") && (
          <span className="absolute bottom-3 left-3 max-w-[85%] bg-white/95 px-2 py-1 text-xs text-foreground">
            {product.imageKind === "pending" ? textFor(language,"Фото уточняется","Photo pending","Surat anyklanýar")
              : note === "sample" ? textFor(language, "Пробник · фото полной версии", "Sample · full size shown", "Synag nusgasy · doly ölçegiň suraty")
              : note === "illustration" ? textFor(language, "Иллюстрация", "Illustration", "Şekil")
              : textFor(language,"Фото линейки","Product line photo","Önüm tapgyrynyň suraty")}
          </span>
        )}
        <div className="absolute left-4 top-4 flex items-center gap-2">
          {product.badge === "sale" && <span className="bg-accent px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.14em] text-accent-foreground">{t("sale")}</span>}
          {product.badge === "sold-out" && <span className="bg-primary px-3 py-1.5 text-[9px] font-medium uppercase tracking-[0.14em] text-primary-foreground">{t("soldOut")}</span>}
          {product.care?.careType === "professional" && <span className="care-professional-label">{textFor(language,"Для специалистов","Professional use","Hünärmenler üçin")}</span>}
        </div>
      </div>
      <div className="pt-3">
        {product.brand && <p className="mb-1 text-xs font-medium text-muted-foreground">{product.brand}</p>}
        <h3 className="text-base font-medium leading-snug group-hover:underline">{getProductName(product, language)}</h3>
        {product.care && product.care.concerns.length > 0 && <p className="product-card-purpose">{product.care.concerns.slice(0, 2).map(key => getConcernLabel(key, language)).join(" · ")}</p>}
        <div className="mt-3 flex items-center gap-3 text-xs">
          <span className="font-medium text-foreground">{priceLabel(product, language)}</span>
          {product.originalPrice && <span className="text-muted-foreground/60 line-through">{money(product.originalPrice)}</span>}
          {product.availability && <span className="ml-auto text-[10px] text-accent">{getProductAvailability(product, language)}</span>}
        </div>
      </div>
    </Link>
  );
}
