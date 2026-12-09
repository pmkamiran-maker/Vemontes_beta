import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import BeautyRecommender from "@/components/BeautyRecommender";
import { brandCollections } from "@/data/brandCollections";
import { brandKey, filterByBrand, getCatalogBrands } from "@/data/catalogBrands";
import { productTypes } from "@/data/productTypes";
import { careTypeOptions, concernOptions, matchesCareFilters, matchesProductSearch, readCareFilters, skinTypeOptions, type CareFilters } from "@/data/productCare";
import { useLanguage } from "@/i18n";
import { useCatalog } from "@/context/CatalogContext";

const copy = {
  ru: { home: "Главная", sort: "Сортировка", featured: "По порядку", priceAsc: "Сначала дешевле", priceDesc: "Сначала дороже", products: "Товаров", brands: "Бренды", allBrands: "Все бренды", empty: "По этим фильтрам ничего не нашлось", emptyHelp: "Попробуйте убрать один из фильтров или выбрать другую задачу ухода.", filters: "Подобрать уход", skin: "Тип кожи", concern: "Для чего", use: "Применение", allUse: "Любое", type: "Тип средства", clear: "Сбросить фильтры", subtitle: "Выберите тип кожи и задачу — найдите свой уход.", hint: "В одной группе можно выбрать несколько вариантов. Тип кожи и задача учитываются вместе.", selected: "Выбрано", loading: "Загружаем каталог…", error: "Не удалось загрузить каталог.", retry: "Повторить" },
  en: { home: "Home", sort: "Sort", featured: "Featured", priceAsc: "Price: low to high", priceDesc: "Price: high to low", products: "Products", brands: "Brands", allBrands: "All brands", empty: "No products match these filters", emptyHelp: "Remove a filter or choose a different care goal.", filters: "Find your care", skin: "Skin type", concern: "Care goal", use: "Use", allUse: "Any", type: "Product type", clear: "Clear filters", subtitle: "Choose your skin type and care goal to find your routine.", hint: "Select several alternatives in a group. Skin type and care goal are combined.", selected: "Selected", loading: "Loading the catalog…", error: "The catalog could not be loaded.", retry: "Try again" },
  tm: { home: "Baş sahypa", sort: "Tertiplemek", featured: "Katalog tertibi", priceAsc: "Arzandan gymmada", priceDesc: "Gymmatdan arzana", products: "Önümler", brands: "Brendler", allBrands: "Ähli brendler", empty: "Bu süzgüçler boýunça önüm tapylmady", emptyHelp: "Bir süzgüji aýyryň ýa-da başga ideg maksadyny saýlaň.", filters: "Idegi saýlamak", skin: "Deri görnüşi", concern: "Näme üçin", use: "Ulanylyşy", allUse: "Islendik", type: "Önümiň görnüşi", clear: "Süzgüçleri arassalamak", subtitle: "Deri görnüşini we ideg maksadyny saýlaň.", hint: "Bir topardan birnäçe görnüş saýlap bilersiňiz. Dürli toparlar bilelikde ulanylýar.", selected: "Saýlanan", loading: "Katalog ýüklenýär…", error: "Katalog ýüklenmedi.", retry: "Gaýtadan synanyş" },
};

export default function Shop() {
  const { language, t } = useLanguage();
  const ui = copy[language];
  const { products, error, isLoading, reload } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { hash } = useLocation();
  useEffect(() => { if (hash === "#care-filters") setFiltersOpen(true); }, [hash]);
  const careFilters = readCareFilters(searchParams);
  const collection = brandCollections.find(line => line.key === searchParams.get("collection"));
  const brands = getCatalogBrands(products);
  const selectedBrand = brandKey(searchParams.get("brand"));
  const query = searchParams.get("q")?.trim() ?? "";
  const matches = products.filter(product => matchesProductSearch(product, query, language));
  const brandMatches = filterByBrand(matches, selectedBrand);
  const assortment = collection ? brandMatches.filter(product => brandKey(product.brand) === "VEMONTES" && collection.matches.test(product.nameEn ?? product.name)) : brandMatches;
  const requestedCategory = searchParams.get("category");
  const selectedType = productTypes.find(item => item.key === requestedCategory);
  const department = ["skincare", "makeup", "sets"].find(item => item === requestedCategory);
  const selectedCategory = selectedType?.key ?? department ?? "all";
  const categoryMatches = assortment.filter(product => selectedType ? product.productType === selectedType.ru : !department || product.category === department);
  const visibleProducts = categoryMatches.filter(product => matchesCareFilters(product, careFilters));
  const sort = searchParams.get("sort") ?? "default";
  if (sort === "price-asc") visibleProducts.sort((a, b) => Number(a.priceNeedsReview) - Number(b.priceNeedsReview) || a.price - b.price);
  if (sort === "price-desc") visibleProducts.sort((a, b) => Number(a.priceNeedsReview) - Number(b.priceNeedsReview) || b.price - a.price);
  const careCount = careFilters.skin.length + careFilters.concern.length + Number(!!careFilters.use);
  const hasFilters = !!(careCount || selectedBrand || collection || selectedCategory !== "all");

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all" || value === "default") next.delete(key); else next.set(key, value);
    if (key === "brand") next.delete("collection");
    setSearchParams(next, { preventScrollReset: true });
  };
  const toggleChoice = (group: "skin" | "concern", key: string) => {
    const selected: string[] = careFilters[group];
    setParam(group, (selected.includes(key) ? selected.filter(value => value !== key) : [...selected, key]).join(","));
  };
  const reset = () => {
    const next = new URLSearchParams(searchParams);
    for (const key of ["skin", "concern", "use", "brand", "category", "collection"]) next.delete(key);
    setSearchParams(next, { preventScrollReset: true });
  };
  const countFor = (group: "skin" | "concern", key: string) => categoryMatches.filter(product => matchesCareFilters(product, { ...careFilters, [group]: [key] } as CareFilters)).length;
  const typeAssortment = assortment.filter(product => matchesCareFilters(product, careFilters));

  return <>
    <section className="catalog-shell">
      <nav className="store-crumb" aria-label={ui.home}><Link to="/">{ui.home}</Link><span>/</span>{t("shop")}</nav>
      <h1>{query ? `«${query}»` : collection?.name ?? (selectedBrand || t("shopHeading"))}</h1>
      <p className="catalog-intro">{ui.subtitle}</p>
      <div className="catalog-brand-filters" role="group" aria-label={ui.brands}>
        <span>{ui.brands}</span>
        <div className="catalog-brand-options">
          <button type="button" aria-pressed={!selectedBrand} onClick={() => setParam("brand", "")}>{ui.allBrands} <small>{products.length}</small></button>
          {brands.map(brand => <button key={brand.key} type="button" aria-pressed={selectedBrand === brand.key} onClick={() => setParam("brand", brand.key)}>{brand.name} <small>{brand.count}</small></button>)}
        </div>
      </div>
      <div className="catalog-care" id="care-filters">
        <div className="catalog-care-heading">
          <h2><SlidersHorizontal size={18}/>{ui.filters}{careCount > 0 && <span className="filter-count">{careCount}</span>}</h2>
          <button type="button" className="catalog-filter-toggle" aria-label={ui.filters} aria-expanded={filtersOpen} aria-controls="care-filter-panel" onClick={() => setFiltersOpen(value => !value)}><ChevronDown size={19} className={filtersOpen ? "rotate-180" : ""}/></button>
        </div>
        <div id="care-filter-panel" className={`catalog-care-panel${filtersOpen ? " is-open" : ""}`}>
          <fieldset><legend>{ui.skin}</legend><div className="care-filter-options">
            {skinTypeOptions.map(option => {
              const count = countFor("skin", option.key);
              const checked = careFilters.skin.includes(option.key);
              return <label key={option.key} className={count || checked ? "" : "is-unavailable"}><input type="checkbox" checked={checked} disabled={!count && !checked && !isLoading} onChange={() => toggleChoice("skin", option.key)} /><span>{option[language]}</span><small>{count}</small></label>;
            })}
          </div></fieldset>
          <fieldset><legend>{ui.concern}</legend><div className="care-filter-options">
            {concernOptions.map(option => {
              const count = countFor("concern", option.key);
              const checked = careFilters.concern.includes(option.key);
              return <label key={option.key} className={count || checked ? "" : "is-unavailable"}><input type="checkbox" checked={checked} disabled={!count && !checked && !isLoading} onChange={() => toggleChoice("concern", option.key)} /><span>{option[language]}</span><small>{count}</small></label>;
            })}
          </div></fieldset>
          <div className="care-filter-bottom"><label>{ui.use}<select aria-label={ui.use} value={careFilters.use} onChange={event => setParam("use", event.target.value)}><option value="">{ui.allUse}</option>{careTypeOptions.map(option => <option key={option.key} value={option.key}>{option[language]}</option>)}</select></label><p>{ui.hint}</p></div>
        </div>
      </div>
      {hasFilters && <div className="catalog-selected" aria-label={ui.selected}>
        {collection && <button type="button" onClick={() => setParam("collection", "")}>{collection.name}<X size={13}/></button>}
        {selectedBrand && <button type="button" onClick={() => setParam("brand", "")}>{selectedBrand}<X size={13}/></button>}
        {selectedCategory !== "all" && <button type="button" onClick={() => setParam("category", "")}>{selectedType?.[language] ?? t(department as "skincare" | "makeup" | "sets")}<X size={13}/></button>}
        {skinTypeOptions.filter(option => careFilters.skin.includes(option.key)).map(option => <button key={option.key} type="button" onClick={() => toggleChoice("skin", option.key)}>{option[language]}<X size={13}/></button>)}
        {concernOptions.filter(option => careFilters.concern.includes(option.key)).map(option => <button key={option.key} type="button" onClick={() => toggleChoice("concern", option.key)}>{option[language]}<X size={13}/></button>)}
        {careFilters.use && <button type="button" onClick={() => setParam("use", "")}>{careTypeOptions.find(option => option.key === careFilters.use)?.[language]}<X size={13}/></button>}
        <button type="button" className="catalog-reset" onClick={reset}>{ui.clear}</button>
      </div>}
      <div className="catalog-tools">
        <p role="status" aria-live="polite">{isLoading ? ui.loading : <>{ui.products} <b data-testid="catalog-count">{visibleProducts.length}</b></>}</p>
        <div className="catalog-selects">
          <label>{ui.type}<select aria-label={ui.type} value={selectedCategory} onChange={event => setParam("category", event.target.value)}>
            <option value="all">{t("all")} ({typeAssortment.length})</option>
            {department && <option value={department}>{t(department as "skincare" | "makeup" | "sets")}</option>}
            {productTypes.map(type => <option key={type.key} value={type.key}>{type[language]} ({typeAssortment.filter(product => product.productType === type.ru).length})</option>)}
          </select></label>
          <label>{ui.sort}<select aria-label={ui.sort} value={sort} onChange={event => setParam("sort", event.target.value)}><option value="default">{ui.featured}</option><option value="price-asc">{ui.priceAsc}</option><option value="price-desc">{ui.priceDesc}</option></select></label>
        </div>
      </div>
      {error && <p role="alert" className="catalog-empty">{ui.error} <button type="button" className="underline" onClick={() => void reload()}>{ui.retry}</button></p>}
      {!error && !isLoading && !visibleProducts.length && <div className="catalog-empty"><h2>{ui.empty}</h2><p>{ui.emptyHelp}</p>{hasFilters && <button type="button" onClick={reset}>{ui.clear}</button>}</div>}
      <div aria-busy={isLoading} className="catalog-grid">
        {isLoading && !products.length && Array.from({ length: 8 }, (_, index) => <div key={index} className="catalog-skeleton" aria-hidden="true"><div/><span/><span/></div>)}
        {visibleProducts.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
      </div>
    </section>
    <div className="catalog-advisor"><BeautyRecommender /></div>
  </>;
}
