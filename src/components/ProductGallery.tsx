import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, ListOrdered, X } from "lucide-react";
import GalleryGuide from "./GalleryGuide";
import { getProductImages } from "@/data/imageGallery";
import { galleryCaption } from "@/data/galleryCaption";
import { productImageSrcSet } from "@/data/imageDelivery";
import { getProductName, type Product } from "@/data/products";
import { textFor } from "@/lib/commerce";
import { useLanguage } from "@/i18n";

export default function ProductGallery({ product }: { product: Product }) {
  const { language, t } = useLanguage();
  const photos = getProductImages(product);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const name = getProductName(product, language);
  const withGuide = photos.length === 1 && !!product.care?.locales[language].steps.length;
  const isGuide = withGuide && index === 1;
  const count = photos.length + Number(withGuide);
  const current = photos[Math.min(index, Math.max(count - 1, 0))] || "/placeholder.svg";
  const caption = isGuide ? undefined : galleryCaption(product, current, name, language);
  const move = (difference: number) => setIndex(i => (i + difference + count) % count);
  const label = (ru: string, en: string, tm: string) => textFor(language, ru, en, tm);
  const guideLabel = label("Памятка", "Guide", "Görkezme");
  const previousLabel = withGuide ? label("Назад", "Back", "Yza") : label("Предыдущее фото", "Previous photo", "Öňki surat");
  const nextLabel = withGuide ? label("Далее", "Next", "Indiki") : label("Следующее фото", "Next photo", "Indiki surat");
  useEffect(() => {
    setIndex(0);
    setZoom(false);
  }, [product.slug, count]);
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

  const swipe = {
    onTouchStart(event: React.TouchEvent) {
      const touch = event.touches[0];
      swipeStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchCancel() { swipeStart.current = null; },
    onTouchEnd(event: React.TouchEvent) {
      const start = swipeStart.current;
      swipeStart.current = null;
      const end = event.changedTouches[0];
      if (!start || !end || count < 2) return;
      const dx = end.clientX - start.x;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.y)) move(dx < 0 ? 1 : -1);
    },
  };
  return <div className="min-w-0">
    <div className="relative aspect-square overflow-hidden border border-border bg-white"
      {...swipe}>
      {isGuide ? <GalleryGuide product={product} /> : <img key={current} src={current} srcSet={productImageSrcSet(current)}
        sizes="(max-width: 1024px) 100vw, 55vw"
        loading="eager" fetchPriority="high" decoding="async" alt={name}
        className="absolute inset-0 h-full w-full object-contain"
        onError={event => { event.currentTarget.srcset = ""; event.currentTarget.src = "/placeholder.svg"; event.currentTarget.onerror = null; }} />}
      {!isGuide && product.badge === "sale" && <span className="absolute left-4 top-4 bg-primary px-4 py-2 text-xs uppercase text-primary-foreground">{t("sale")}</span>}
      <button type="button" className="absolute right-3 top-3 grid h-11 w-11 place-items-center border border-border bg-white/90 text-foreground"
        aria-label={isGuide ? guideLabel : label("Увеличить фотографию", "Enlarge photo", "Suraty ulaltmak")} onClick={() => setZoom(true)}>
        <Expand size={18} />
      </button>
      {count > 1 && <>
        <button type="button" onClick={() => move(-1)}
          aria-label={previousLabel}
          className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-border bg-white/95 text-foreground"><ChevronLeft /></button>
        <button type="button" onClick={() => move(1)}
          aria-label={nextLabel}
          className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center border border-border bg-white/95 text-foreground"><ChevronRight /></button>
        <span className="absolute bottom-3 right-3 bg-white/90 px-3 py-2 text-xs text-foreground" aria-live="polite">
          {index + 1} / {count}
        </span>
      </>}
    </div>
    {caption && <p className="mt-3 text-sm leading-relaxed text-muted-foreground" aria-live="polite">{caption}</p>}
    {count > 1 && <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-2" role="group" aria-label={withGuide ? label("Фото и памятка", "Photo and guide", "Surat we görkezme") : label("Все фотографии", "All photos", "Ähli suratlar")}>
      {photos.map((photo, i) => <button key={photo} type="button" onClick={() => setIndex(i)} aria-pressed={i === index}
        aria-label={label("Фото", "Photo", "Surat") + " " + (i + 1)}
        className={"h-20 w-20 shrink-0 overflow-hidden border bg-white p-1 transition-colors sm:h-24 sm:w-24 " + (i === index ? "border-foreground" : "border-border")}>
        <img src={photo} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain"
          onError={event => { event.currentTarget.src = "/placeholder.svg"; event.currentTarget.onerror = null; }} />
      </button>)}
      {withGuide && <button type="button" onClick={() => setIndex(1)} aria-pressed={isGuide}
        className={"flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-2 border bg-neutral-50 text-[11px] sm:h-24 sm:w-24 " + (isGuide ? "border-foreground" : "border-border")}>
        <ListOrdered size={20} aria-hidden="true" />{guideLabel}
      </button>}
    </div>}
    {zoom && <div role="dialog" aria-modal="true" aria-label={name}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 text-white"
      onClick={() => setZoom(false)}>
      <button type="button" className="absolute right-4 top-4 grid h-12 w-12 place-items-center border border-white/40"
        onClick={() => setZoom(false)} aria-label={label("Закрыть", "Close", "Ýapmak")}><X /></button>
      {count > 1 && <button type="button" className="absolute left-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/40 bg-black/55"
        onClick={event => {event.stopPropagation(); move(-1);}} aria-label={previousLabel}><ChevronLeft /></button>}
      <figure {...swipe} className="flex max-h-[90vh] max-w-[88vw] flex-col items-center gap-3" onClick={event => event.stopPropagation()}>
        {isGuide ? <div className="aspect-square w-[min(86vw,78vh,38rem)]"><GalleryGuide product={product} /></div>
          : <img src={current} alt={name} className="min-h-0 max-h-[86vh] max-w-full object-contain" />}
        {caption && <figcaption className="max-w-2xl shrink-0 px-4 text-center text-sm leading-relaxed" aria-live="polite">{caption}</figcaption>}
      </figure>
      {count > 1 && <button type="button" className="absolute right-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/40 bg-black/55"
        onClick={event => {event.stopPropagation(); move(1);}} aria-label={nextLabel}><ChevronRight /></button>}
    </div>}
  </div>;
}
