import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, ListOrdered, X } from "lucide-react";
import GalleryGuide from "./GalleryGuide";
import { getProductImages } from "@/data/imageGallery";
import { galleryCaption, photoNote } from "@/data/galleryCaption";
import { productImageSrcSet } from "@/data/imageDelivery";
import { getProductName, type Product } from "@/data/products";
import { textFor } from "@/lib/commerce";
import { useLanguage } from "@/i18n";

// The supplier provided small pack shots. Keep them at their native size,
// including in the lightbox. Read the quantity from the current localized title.
function PackSlide({ src, name, label, onError }: { src: string; name: string; label: string; onError: () => void }) {
  const split = name.lastIndexOf(" · ");
  const title = split < 0 ? name : name.slice(0, split);
  const amount = split < 0 ? "" : name.slice(split + 3);
  return <div className="flex h-full flex-col items-center justify-center gap-[4%] bg-white px-[17%] text-center text-neutral-900 [container-type:inline-size]">
    <p className="text-[10px] font-medium uppercase tracking-[.16em] text-neutral-500">{label}</p>
    <img alt={name} src={src} onError={onError} className="max-h-[34%] w-auto shrink-0 object-contain" />
    <div className="w-full border-t border-neutral-200 pt-[5%]">
      <p className="text-balance text-[clamp(12px,5cqw,20px)] leading-tight">{title}</p>
      {amount && <p className="mt-2 text-balance text-[clamp(15px,8cqw,32px)] font-medium leading-tight tracking-tight">{amount}</p>}
    </div>
  </div>;
}

export default function ProductGallery({ product }: { product: Product }) {
  const { language, t } = useLanguage();
  const [failed, setFailed] = useState<string[]>([]);
  const photos = getProductImages(product).filter(url => !failed.includes(url));
  const discard = (url: string) => setFailed(prev => prev.includes(url) ? prev : [...prev, url]);
  const [selected, select] = useState("");
  const [zoom, setZoom] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const name = getProductName(product, language);
  const withGuide = photos.length === 1 && !!product.care?.locales[language].steps.length;
  const slides = withGuide ? [...photos, "guide"] : photos;
  const index = Math.max(0, slides.indexOf(selected));
  const count = slides.length;
  const isGuide = slides[index] === "guide";
  const current = photos[index] || "/placeholder.svg";
  const caption = isGuide ? undefined : galleryCaption(product, current, name, language);
  const move = (difference: number) => {
    if (count > 1) select(slides[(index + difference + count) % count]);
  };
  const label = (ru: string, en: string, tm: string) => textFor(language, ru, en, tm);
  const packLabel = label("Упаковка", "Packaging", "Gaplama");
  const isPackaging = (url: string) => ["pack", "archive"].includes(photoNote(product, url) ?? "");
  const isPack = !isGuide && isPackaging(current);
  const packSlide = isPack ? <PackSlide src={current} name={name} label={packLabel} onError={() => discard(current)} /> : null;
  const guideLabel = label("Памятка", "Guide", "Görkezme");
  const previousLabel = withGuide ? label("Назад", "Back", "Yza") : label("Предыдущее фото", "Previous photo", "Öňki surat");
  const nextLabel = withGuide ? label("Далее", "Next", "Indiki") : label("Следующее фото", "Next photo", "Indiki surat");
  useEffect(() => {
    select("");
    setFailed([]);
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
  });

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
      {isGuide ? <GalleryGuide product={product} /> : packSlide ?? <img key={current} src={current} srcSet={productImageSrcSet(current)}
        sizes="(max-width: 1024px) 100vw, 55vw"
        loading="eager" {...{ fetchpriority: "high" }} decoding="async" alt={name}
        className="absolute inset-0 h-full w-full object-contain"
        onError={photos.length ? () => discard(current) : undefined} />}
      {!isGuide && product.badge === "sale" && <span className="absolute left-4 top-4 bg-primary px-4 py-2 text-xs uppercase text-primary-foreground">{t("sale")}</span>}
      <button type="button" className="absolute right-3 top-3 grid h-11 w-11 place-items-center border border-border bg-white/90 text-foreground"
        aria-label={isGuide ? guideLabel : isPack ? packLabel : label("Увеличить фотографию", "Enlarge photo", "Suraty ulaltmak")} onClick={() => setZoom(true)}>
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
      {photos.map((photo, i) => <button key={photo} type="button" onClick={() => select(photo)} aria-pressed={i === index}
        aria-label={(isPackaging(photo) ? packLabel : label("Фото", "Photo", "Surat")) + " " + (i + 1)}
        className={"h-20 w-20 shrink-0 overflow-hidden border bg-white p-1 transition-colors sm:h-24 sm:w-24 " + (i === index ? "border-foreground" : "border-border")}>
        <img src={photo} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain"
          onError={() => discard(photo)} />
      </button>)}
      {withGuide && <button type="button" onClick={() => select("guide")} aria-pressed={isGuide}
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
        {isGuide || isPack ? <div className="aspect-square w-[min(86vw,78vh,38rem)]">{packSlide ?? <GalleryGuide product={product} />}</div>
          : <img src={current} alt={name} onError={photos.length ? () => discard(current) : undefined} className="min-h-0 max-h-[86vh] max-w-full object-contain" />}
        {caption && <figcaption className="max-w-2xl shrink-0 px-4 text-center text-sm leading-relaxed" aria-live="polite">{caption}</figcaption>}
      </figure>
      {count > 1 && <button type="button" className="absolute right-3 top-1/2 z-10 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/40 bg-black/55"
        onClick={event => {event.stopPropagation(); move(1);}} aria-label={nextLabel}><ChevronRight /></button>}
    </div>}
  </div>;
}
