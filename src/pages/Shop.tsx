import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ProductCard from "@/components/ProductCard";
import BeautyRecommender from "@/components/BeautyRecommender";
import { brandCollections } from "@/data/brandCollections";
import { brandKey, filterByBrand, getCatalogBrands } from "@/data/catalogBrands";
import { productTypes } from "@/data/productTypes";
import { useLanguage } from "@/i18n";
import { useCatalog } from "@/context/CatalogContext";

export default function Shop() {
  const { language, t } = useLanguage();
  const { products, error, isLoading, reload } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const collection = brandCollections.find(line => line.key === searchParams.get("collection"));
  const brands = getCatalogBrands(products);
  const selectedBrand = brandKey(searchParams.get("brand"));
  const query = searchParams.get("q")?.trim().toLocaleLowerCase() ?? "";
  const matches = query ? products.filter(p => [p.name, p.nameRu, p.nameEn, p.brand, p.productType].some(field => field?.toLocaleLowerCase().includes(query))) : products;
  const brandMatches = filterByBrand(matches, selectedBrand);
  const assortment = collection ? brandMatches.filter(product => brandKey(product.brand) === "VEMONTES" && collection.matches.test(product.nameEn ?? product.name)) : brandMatches;
  const requestedCategory = searchParams.get("category");
  const selectedType = productTypes.find(item => item.key === requestedCategory);
  const department = ["skincare", "makeup", "sets"].find(item => item === requestedCategory);
  const selectedCategory = selectedType?.key ?? department ?? "all";
  const [sort, setSort] = useState("default");
  const visibleProducts = assortment.filter(product =>
    selectedType ? product.productType === selectedType.ru : !department || product.category === department
  );
  if (sort === "price-asc") visibleProducts.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") visibleProducts.sort((a, b) => b.price - a.price);
  const ui = {
    ru: ["Главная", "Сортировка", "По порядку", "Сначала дешевле", "Сначала дороже", "Товаров", "Бренды", "Все бренды", "Товары не найдены"],
    en: ["Home", "Sort", "Featured", "Price: low to high", "Price: high to low", "Products", "Brands", "All brands", "No products found"],
    tm: ["Baş sahypa", "Tertiplemek", "Katalog tertibi", "Arzandan gymmada", "Gymmatdan arzana", "Önümler", "Brendler", "Ähli brendler", "Önüm tapylmady"],
  }[language];
  const filters = [
    { value: "all", label: t("all"), count: assortment.length },
    ...productTypes.map(type => ({
      value: type.key, label: type[language], count: assortment.filter(product => product.productType === type.ru).length,
    })),
  ];
  const selectionLabel = selectedType?.[language] ?? (department ? t(department as "skincare" | "makeup" | "sets") : t("fullSelection"));
  const selectCategory = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "all") next.delete("category"); else next.set("category", value);
    setSearchParams(next);
  };
  const selectBrand = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete("collection");
    if (value) next.set("brand", value); else next.delete("brand");
    setSearchParams(next);
  };
  return (
    <>
      <section className="catalog-shell">
        <nav className="store-crumb"><Link to="/">{ui[0]}</Link><span>/</span>{t("shop")}</nav>
        <h1>{query ? "«" + query + "»" : collection?.name ?? (selectedBrand || t("shopHeading"))}</h1>
        <div className="catalog-brand-filters" role="group" aria-label={ui[6]}>
          <span>{ui[6]}</span>
          <div className="catalog-brand-options">
            <button type="button" aria-pressed={!selectedBrand} onClick={() => selectBrand("")}>{ui[7]} <small>{products.length}</small></button>
            {brands.map(brand => <button key={brand.key} type="button" aria-pressed={selectedBrand === brand.key}
              onClick={() => selectBrand(brand.key)}>{brand.name} <small>{brand.count}</small></button>)}
          </div>
        </div>
        <div className="catalog-types" aria-label={t("catalog")}>
          {filters.map(filter => (
            <button key={filter.value} type="button" onClick={() => selectCategory(filter.value)} aria-pressed={selectedCategory === filter.value}>
              {filter.label} <small>{filter.count}</small>
            </button>
          ))}
        </div>
        <div className="catalog-tools">
          <p>{selectedBrand ? selectedBrand + " · " : ""}{selectionLabel} · {ui[5]} <b>{visibleProducts.length}</b></p>
          <select aria-label={ui[1]} value={sort} onChange={event => setSort(event.target.value)}>
            <option value="default">{ui[2]}</option><option value="price-asc">{ui[3]}</option><option value="price-desc">{ui[4]}</option>
          </select>
        </div>
          {error && <p role="alert" className="mb-6">
            {language === "ru" ? "Не удалось загрузить каталог. " : language === "en" ? "The catalog could not be loaded. " : "Katalog ýüklenmedi. "}
            <button type="button" className="underline" onClick={() => void reload()}>
              {language === "ru" ? "Повторить" : language === "en" ? "Try again" : "Gaýtadan synanyş"}
            </button>
          </p>}
          {!error && !isLoading && !visibleProducts.length && <p className="catalog-empty" role="status">{ui[8]}</p>}
          <div aria-busy={isLoading} className="catalog-grid">
            {visibleProducts.map((product, index) => <ProductCard key={product.slug} product={product} index={index} />)}
          </div>
      </section>
      <div className="catalog-advisor"><BeautyRecommender /></div>
    </>
  );
}
