import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLanguage, type Language } from "@/i18n";
import { productTypes } from "@/data/productTypes";
import { brandCollections } from "@/data/brandCollections";
import { brandShopUrl, getCatalogBrands } from "@/data/catalogBrands";
import { useCatalog } from "@/context/CatalogContext";
import { useFavorites } from "@/context/FavoritesContext";
import { getProductName } from "@/data/products";
import { matchesProductSearch } from "@/data/productCare";
import { textFor } from "@/lib/commerce";
import BrandMark from "./BrandMark";
import "./Header.css";

const words = {
  ru: ["Продукты", "По типу", "По назначению", "Акции", "Отзывы", "Вопросы", "События", "Поиск"],
  en: ["Product", "by type", "by function", "Promotion", "Review", "Q&A", "Event", "Search"],
  tm: ["Önümler", "Görnüşi boýunça", "Maksady boýunça", "Arzanladyşlar", "Synlar", "Soraglar", "Çäreler", "Gözleg"],
};
export default function Header() {
  const { language, setLanguage, t } = useLanguage();
  const { user } = useAuth();
  const { totalItems } = useCart();
  const { products, isLoading } = useCatalog();
  const { slugs } = useFavorites();
  const brands = getCatalogBrands(products);
  const location = useLocation();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState("");
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const phoneSearch = useRef<HTMLInputElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const root = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const labels = words[language];
  const groups = [
    [{ to: "/shop", label: t("allProducts") }, ...brandCollections.map(x => ({ to: "/shop?collection=" + x.key, label: x.name }))],
    productTypes.map(x => ({ to: "/shop?category=" + x.key, label: x[language] })),
    [{ to: "/shop", label: { ru: "Все бренды", en: "All brands", tm: "Ähli brendler" }[language] }, ...brands.map(brand => ({ to: brandShopUrl(brand.key), label: brand.name }))],
  ];
  const groupLabels = [labels[0], labels[1], { ru: "По бренду", en: "By brand", tm: "Brend boýunça" }[language]];
  const close = () => { setPanel(""); setMobile(false); };
  useEffect(() => {
    close();
    setTerm(location.pathname === "/shop" ? new URLSearchParams(location.search).get("q") ?? "" : "");
    phoneSearch.current?.blur();
  }, [location.key, location.pathname, location.search]);
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 24);
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    scroll(); window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { window.removeEventListener("scroll", scroll); document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  useEffect(() => { if (panel === "search") search.current?.focus(); }, [panel]);
  const toggle = (key: string) => setPanel(current => current === key ? "" : key);
  const phoneMenu = () => { setMobile(!mobile); setPanel(""); };
  const favorites = textFor(language, "Избранное", "Favorites", "Halanlarym");
  const hint = textFor(language, "Поиск по товарам и брендам", "Search products and brands", "Önüm ýa-da brend gözle");
  const showMatches = panel === "suggest" && term.trim().length > 0;
  const matches = showMatches ? products.filter(p => matchesProductSearch(p, term, language)).slice(0, 5) : [];
  const resultsUrl = term.trim() ? "/shop?q=" + encodeURIComponent(term.trim()) : "/shop";
  return <header ref={root} className={"vm-header" + (location.pathname === "/" && !scrolled && !mobile && !panel ? " over-film" : "")}>
    <div className="vm-phone-head">
      <div className="vm-phone-row">
        <button type="button" aria-label={mobile ? t("menuClose") : t("menuOpen")} aria-controls="vm-store-menu" aria-expanded={mobile} onClick={phoneMenu}>
          {mobile ? <X size={22} /> : <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 6.5h16M3 11h16M3 15.5h11" /></svg>}
        </button>
        <Link className="vm-wordmark" to="/" onClick={close}>VEMONTES</Link>
        <Link className="vm-saved" to="/favorites" aria-label={favorites} onClick={close}>
          <Heart size={22} strokeWidth={1.6} fill={location.pathname === "/favorites" ? "currentColor" : "none"} />
          {slugs.length > 0 && <i aria-hidden="true" />}
        </Link>
      </div>
      <form role="search" className="vm-phone-search" onSubmit={event => {
        event.preventDefault(); close(); phoneSearch.current?.blur(); navigate(resultsUrl);
      }}>
        <button type="submit" aria-label={labels[7]}><Search size={19} strokeWidth={1.7} /></button>
        <input type="text" ref={phoneSearch} inputMode="search" enterKeyHint="search" autoComplete="off" value={term}
          aria-label={hint} placeholder={hint}
          onFocus={() => { setMobile(false); setPanel("suggest"); }}
          onChange={event => { setTerm(event.target.value); setPanel("suggest"); }} />
        {term && <button type="button" aria-label={textFor(language, "Очистить поиск", "Clear search", "Gözlegi arassala")}
          onClick={() => { setTerm(""); phoneSearch.current?.focus(); }}><X size={16} /></button>}
      </form>
      {showMatches && <div className="vm-suggestions">
        {matches.map(product => <Link key={product.slug} to={"/product/" + product.slug} onClick={close}>
          {getProductName(product, language)}
        </Link>)}
        {!isLoading && !matches.length && <p role="status">{textFor(language, "Ничего не найдено", "No matches", "Hiç zat tapylmady")}</p>}
        <Link className="vm-results" to={resultsUrl} onClick={close}>{textFor(language, "Все результаты", "All results", "Ähli netijeler")}</Link>
      </div>}
    </div>
    <div className="vm-bar">
      <Link className="vm-logo" to="/" onClick={close} aria-label="Vemontes Ashgabat"><BrandMark /></Link>
      <nav id="vm-store-menu" aria-label={t("shop")} className={mobile ? "open" : ""}>
        <div className="vm-phone-options">
          <Link to="/shop" onClick={close}>{t("allProducts")}</Link>
          <select aria-label={t("language")} value={language} onChange={e => setLanguage(e.target.value as Language)}>
            {["ru","en","tm"].map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
          </select>
        </div>
        {groups.map((links, i) => <div className="vm-group" key={i}>
          <button aria-expanded={panel === String(i)} onClick={() => toggle(String(i))}>{groupLabels[i]}</button>
          {panel === String(i) && <div className="vm-sub">{links.map(x => <Link key={x.to} to={x.to} onClick={close}>{x.label}</Link>)}</div>}
        </div>)}
        {["/shop#care-filters", "/promotion", "/reviews", "/contact", "/events"].map((to, i) => <Link key={to} to={to} onClick={close}>{labels[i+2]}</Link>)}
      </nav>
      <div className="vm-actions">
        <select aria-label={t("language")} value={language} onChange={e => setLanguage(e.target.value as Language)}>{["ru","en","tm"].map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}</select>
        <button aria-label={labels[7]} aria-expanded={panel === "search"} onClick={() => { setMobile(false); toggle("search"); }}><Search/></button>
        <Link to={user ? "/account" : "/login"} aria-label={t("account")}><UserRound/></Link>
        <Link to="/cart" aria-label={t("basket")}><ShoppingBag/>{totalItems > 0 && <small>{totalItems}</small>}</Link>
        <button className="vm-menu" aria-label={mobile ? t("menuClose") : t("menuOpen")} aria-expanded={mobile} onClick={() => { setMobile(!mobile); setPanel(""); }}>{mobile ? <X/> : <Menu/>}</button>
      </div>
    </div>
    {panel === "search" && <form className="vm-search" onSubmit={e => { e.preventDefault(); navigate("/shop?q=" + encodeURIComponent(query.trim())); close(); }}>
      <input ref={search} type="search" aria-label={labels[7]} placeholder={labels[7]} value={query} onChange={e=>setQuery(e.target.value)}/><button>{labels[7]}</button>
    </form>}
  </header>;
}
