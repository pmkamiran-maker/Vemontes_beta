import { priceLabel, textFor } from "@/lib/commerce";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import ProductPhoto from "@/components/ProductPhoto";
import { getProductName, type Product } from "@/data/products";
import { useLanguage } from "@/i18n";
import { brandShopUrl, getBrandPhotos, getCatalogBrands } from "@/data/catalogBrands";
import "./home.css";

const film = "/media/home-film-kling-clean-20261210.mp4";
const cdn = "https://ecimg.cafe24img.com/pg289b35685386077/vemontes/web/upload/category/editor/";
const lines = [
  { name: "AXCNE", photo: cdn + "2025/07/17/21b9bd7f9415f530b3762a85c13a0508.png", ids: [59, 94, 95] },
  { name: "EXODUO", photo: cdn + "2023/05/30/8b38867903752055be722e9656c45c79.jpg", ids: [5, 100, 101] },
];
const copy = {
  ru: ["Бренды", "Уход за кожей", "Наборы", "Самые продаваемые продукты", "Коллекция VEMONTES", "Весь каталог", "Пауза", "Смотреть видео", "Назад", "Далее"],
  en: ["Brands", "Skincare", "Discovery sets", "Best-selling products", "The VEMONTES collection", "Shop all", "Pause", "Play film", "Previous", "Next"],
  tm: ["Brendler", "Deri idegi", "Önüm toplumlary", "Iň köp satylýan önümler", "VEMONTES toplumy", "Ähli önümler", "Sakla", "Wideony gör", "Yza", "Öňe"],
};

function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const { language } = useLanguage();
  const [autoplay] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const [loadVideo, setLoadVideo] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element || !autoplay) return;
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { setLoadVideo(true); observer.disconnect(); }
      }, { rootMargin: "100px" });
      observer.observe(element);
      return () => observer.disconnect();
    }
    setLoadVideo(true);
  }, [autoplay]);
  useEffect(() => {
    const element = video.current;
    if (!element || !autoplay || !loadVideo) return;
    element.muted = true;
    element.defaultMuted = true;
    const resume = () => {
      if (!document.hidden && element.paused) void element.play().catch(() => { /* Browser autoplay policy: keep poster visible. */ });
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => document.removeEventListener("visibilitychange", resume);
  }, [autoplay, loadVideo]);
  return <section className="film" aria-label={textFor(language, "Видео магазина", "Store film", "Dükanyň wideosy")}>
    <video ref={video} className="home-film" src={loadVideo ? film : undefined} poster="/media/home-film-kling-clean-poster-20261210.jpg"
      autoPlay={loadVideo && autoplay} muted loop playsInline preload="none"
      aria-label={textFor(language, "Уход за кожей", "Skincare", "Deri idegi")} />
    {!autoplay && <button type="button" className="film-play" onClick={() => { setLoadVideo(true); void video.current?.play(); }}><Play size={18}/> {textFor(language, "Смотреть видео", "Play video", "Wideony gör")}</button>}
  </section>;
}

export default function Index() {
  const { language } = useLanguage();
  const { products, isLoading, error } = useCatalog();
  const brands = getCatalogBrands(products);
  const labels = copy[language];
  const rail = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lastInteraction = useRef(0);
  const dragging = useRef(false);
  const moveSelection = (direction: number) => {
    const element = rail.current;
    if (!element || element.children.length < 2) return;
    const step = (element.children[1] as HTMLElement).offsetLeft - (element.children[0] as HTMLElement).offsetLeft;
    const end = element.scrollWidth - element.clientWidth;
    const atEnd = element.scrollLeft >= end - 2;
    const atStart = element.scrollLeft <= 2;
    const left = direction > 0 && atEnd ? 0 : direction < 0 && atStart ? end : element.scrollLeft + direction * step;
    element.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      const element = rail.current;
      if (!element || document.hidden) return;
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight || dragging.current || element.querySelector("a:focus-visible") || Date.now() - lastInteraction.current < 4000) return;
      moveSelection(1);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [paused]);
  const find = (ids: number[]) => ids.flatMap(id => products.find(p => p.slug.endsWith("-" + id)) ?? []);
  const tile = (p: Product) => <Link key={p.slug} to={"/product/" + p.slug} className="home-tile">
    <ProductPhoto product={p} loading="lazy" decoding="async" fetchPriority="low" alt={getProductName(p, language)}/><strong>{getProductName(p, language)}</strong><span>{priceLabel(p, language)}</span>
  </Link>;
  return <div className="vem-home">
    <Film/>
    <section id="collections" className="home-wrap scroll-mt-20">
      <h1 id="brands">{labels[0]}</h1>
      <div className="home-promos home-brands" aria-busy={isLoading}>
        {brands.map(brand => {
          const photos = getBrandPhotos(brand.products, brand.key);
          return <div className="home-brand" key={brand.key}>
            <div className="home-brand-banner" data-brand={brand.key}>
              <Link className="home-brand-mark" to={brandShopUrl(brand.key)}>{brand.name}</Link>
              <div className="home-brand-photos" data-count={photos.length}>
                {photos.map(product => <Link key={product.slug} to={"/product/" + product.slug}>
                  <ProductPhoto product={product} alt={getProductName(product, language)} loading="lazy" decoding="async" fetchPriority="low" />
                </Link>)}
              </div>
            </div>
            <Link className="block" to={brandShopUrl(brand.key)}>
              <strong>{brand.name}</strong>
              <span className="home-brand-count">{brand.count} {textFor(language, "товаров", "products", "önüm")}</span>
            </Link>
          </div>;
        })}
      </div>
      {!isLoading && !brands.length && <p>{error ? textFor(language, "Не удалось загрузить бренды.", "Could not load brands.", "Brendleri ýükläp bolmady.") : textFor(language, "Бренды пока не указаны.", "No brands yet.", "Brendler entek görkezilmedi.")}</p>}
    </section>
    <section className="home-wrap"><div className="home-heading">
      <button aria-label={labels[8]} onClick={() => { lastInteraction.current = Date.now(); moveSelection(-1); }}><ChevronLeft/></button>
      <div><h2>{labels[3]}</h2><p>{labels[4]}</p></div>
      <button aria-label={labels[9]} onClick={() => { lastInteraction.current = Date.now(); moveSelection(1); }}><ChevronRight/></button>
      <button aria-label={language === "ru" ? "Автопрокрутка" : language === "en" ? "Auto-scroll" : "Awtomatiki süýşürmek"} aria-pressed={!paused} onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={17}/> : <Pause size={17}/>}
      </button>
    </div><div ref={rail} className="home-rail"
      onPointerDown={() => { dragging.current = true; lastInteraction.current = Date.now(); }}
      onPointerUp={() => { dragging.current = false; lastInteraction.current = Date.now(); }}
      onPointerCancel={() => { dragging.current = false; }}
      onPointerLeave={() => { dragging.current = false; }}
      onWheel={() => { lastInteraction.current = Date.now(); }}>
      {find([116,97,94,61,1,95,83,93]).map(tile)}
    </div></section>
    {lines.map(line => <section className="home-line" key={line.name}><img className="line-banner" src={line.photo} alt={line.name} loading="lazy" decoding="async" {...{ fetchpriority: "low" }}/><div className="line-detail"><h2>{line.name}</h2><div className="line-products">{find(line.ids).map(tile)}</div><Link to="/shop">{labels[5]}</Link></div></section>)}
  </div>;
}
