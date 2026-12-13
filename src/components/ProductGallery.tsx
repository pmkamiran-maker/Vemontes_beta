import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { getProductImages } from "@/data/imageGallery";
import { getInstagramGalleryCaption } from "@/data/instagramGallery";
import { productImageSrcSet } from "@/data/imageDelivery";
import { getProductName, type Product } from "@/data/products";
import { textFor } from "@/lib/commerce";
import { useLanguage } from "@/i18n";

export default function ProductGallery({ product }: { product: Product }) {
  const { language, t } = useLanguage();
  const photos = getProductImages(product);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const swipeStart = useRef<number | null>(null);
  const name = getProductName(product, language);
  const count = photos.length;
  const current = photos[Math.min(index, Math.max(count - 1, 0))] || "/placeholder.svg";
  const caption = getInstagramGalleryCaption(current, name, language);
  const move = (difference: number) => setIndex(i => (i + difference + count) % count);
  const label = (ru: string, en: string, tm: string) => textFor(language, ru, en, tm);
  useEffect(() => {
    setIndex(0);
    setZoom(false);
  }, [product.slug]);
  useEffect(() => {
    if (!zoom) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoom(false);
      if (count > 1 && event.key === "ArrowLeft") move(-1);
      if (count > 1 && event.key === "ArrowRight") move(1);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [zoom, count]);

  return <div className="min-w-0">
    <div className="relative aspect-square overflow-hidden border border-border bg-white"
      onTouchStart={event => { swipeStart.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={event => {
        if (swipeStart.current === null || count < 2) return;
        const difference = (event.changedTouches[0]?.clientX ?? swipeStart.current) - swipeStart.current;
        if (Math.abs(difference) > 55) move(difference < 0 ? 1 : -1);
        swipeStart.current = null;
      }}>
      <img key={current} src={current} srcSet={productImageSrcSet(current)}
        sizes="(max-width: 1024px) 100vw, 55vw"
        loading="eager" fetchPriority="high" decoding="async" alt={name}
        className="absolute inset-0 h-full w-full object-contain"
        onError={event => { event.currentTarget.srcset = ""; event.currentTarget.src = "/placeholder.svg"; event.currentTarget.onerror = null; }} />
      {product.badge === "sale" && <span className="absolute left-4 top-4 bg-primary px-4 py-2 text-xs uppercase text-primary-foreground">{t("sale")}</span>}
      {index === 0 && (product.isFamilyPhoto || product.imageKind === "pending") &&
        <span className="absolute bottom-16 left-3 right-3 bg-white/95 p-3 text-xs text-foreground">
          {product.isFamilyPhoto ? label("Фото линейки. Размер уточняйте в названии.", "Product family photo. Check exact size in the title.", "Önüm tapgyrynyň suraty. Ölçegini adyndan barlaň.") : label("Фото товара уточняется", "Product photo pending", "Önümiň suraty anyklanýar")}
        </span>}
      <button type="button" className="absolute right-3 top-3 grid h-11 w-11 place-items-center border border-border bg-white/90 text-foreground"
        aria-label={label("Увеличить фотографию", "Enlarge photo", "Suraty ulaltmak")} onClick={() => setZoom(true)}>
        <Expand size={18} />
      </button>
      {count > 1 && <>
        <button type="button" onClick={() => move(-1)}
          aria-label={label("Предыдущее фото", "Previous photo", "Öňki surat")}
          className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-border bg-white/95 text-foreground"><ChevronLeft /></button>
        <button type="button" onClick={() => move(1)}
          aria-label={label("Следующее фото", "Next photo", "Indiki surat")}
          className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-border bg-white/95 text-foreground"><ChevronRight /></button>
        <span className="absolute bottom-3 right-3 bg-white/90 px-3 py-2 text-xs text-foreground" aria-live="polite">
          {index + 1} / {count}
        </span>
      </>}
    </div>
    {caption && <p className="mt-3 text-sm leading-relaxed text-muted-foreground" aria-live="polite">{caption}</p>}
    {count > 1 && <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-2" role="group" aria-label={label("Все фотографии", "All photos", "Ähli suratlar")}>
      {photos.map((photo, i) => <button key={photo} type="button" onClick={() => setIndex(i)} aria-pressed={i === index}
        aria-label={label("Фото", "Photo", "Surat") + " " + (i + 1)}
        className={"h-20 w-20 shrink-0 overflow-hidden border bg-white p-1 transition-colors sm:h-24 sm:w-24 " + (i === index ? "border-foreground" : "border-border")}>
        <img src={photo} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain"
          onError={event => { event.currentTarget.src = "/placeholder.svg"; event.currentTarget.onerror = null; }} />
      </button>)}
    </div>}
    {zoom && <div role="dialog" aria-modal="true" aria-label={name}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 text-white"
      onClick={() => setZoom(false)}>
      <button type="button" className="absolute right-4 top-4 grid h-12 w-12 place-items-center border border-white/40"
        onClick={() => setZoom(false)} aria-label={label("Закрыть", "Close", "Ýapmak")}><X /></button>
      {count > 1 && <button type="button" className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/40"
        onClick={event => {event.stopPropagation(); move(-1);}} aria-label={label("Предыдущее фото", "Previous photo", "Öňki surat")}><ChevronLeft /></button>}
      <figure className="flex max-h-[90vh] max-w-[88vw] flex-col items-center gap-3" onClick={event => event.stopPropagation()}>
        <img src={current} alt={name} className="min-h-0 max-h-[86vh] max-w-full object-contain" />
        {caption && <figcaption className="max-w-2xl shrink-0 text-center text-sm leading-relaxed" aria-live="polite">{caption}</figcaption>}
      </figure>
      {count > 1 && <button type="button" className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/40"
        onClick={event => {event.stopPropagation(); move(1);}} aria-label={label("Следующее фото", "Next photo", "Indiki surat")}><ChevronRight /></button>}
    </div>}
  </div>;
}
