import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Droplets, ListOrdered, ShieldCheck } from "lucide-react";
import type { Product } from "@/data/products";
import { getCareTypeLabel, getConcernLabel, getSkinTypeLabel } from "@/data/productCare";
import { useLanguage } from "@/i18n";
import { textFor } from "@/lib/commerce";

export default function ProductCareDetails({ product }: { product: Product }) {
  const { language } = useLanguage();
  const care = product.care;
  if (!care) return <section className="product-care-missing"><h2>{textFor(language, "Применение", "How to use", "Ulanylyşy")}</h2><p>{textFor(language, "Инструкция для этого средства уточняется. Перед применением сверьтесь с упаковкой.", "Instructions for this product are being confirmed. Check the packaging before use.", "Bu önümiň görkezmesi anyklanýar. Ulanylmazdan öň gaplamany barlaň.")}</p><Link to="/contact">{textFor(language, "Уточнить у магазина", "Ask the store", "Dükandan soraň")}</Link></section>;
  const details = care.locales[language];
  return <section className="product-care-section" aria-label={textFor(language, "Подробно об уходе", "Your care guide", "Ideg barada maglumat")}>
    <div className="product-care-header"><p>{textFor(language, "ВАШ УХОД, ШАГ ЗА ШАГОМ", "YOUR CARE, STEP BY STEP", "IDEG, ÄDIMME-ÄDIM")}</p><h2>{textFor(language, "Как работает и как применять", "What it does & how to use it", "Täsiri we ulanylyşy")}</h2></div>
    <div className="product-care-grid">
      <div className="product-care-card">
        <h3><Droplets size={20}/>{care.careType === "accessory" ? textFor(language, "Назначение аксессуара", "About this accessory", "Aksesuaryň maksady") : textFor(language, "Для какой кожи и для чего", "Skin type & care goals", "Haýsy deri üçin we näme maksat bilen")}</h3>
        {care.skinTypes.length > 0 && <div className="product-care-skin"><span>{textFor(language, "Тип кожи", "Skin type", "Deri görnüşi")}</span><div>{care.skinTypes.map(key => key === "all" ? <span className="care-tag" key={key}>{getSkinTypeLabel(key, language)}</span> : <Link className="care-tag" key={key} to={`/shop?skin=${key}`}>{getSkinTypeLabel(key, language)}</Link>)}</div></div>}
        <div className="product-care-tags">{care.concerns.map(key => <Link className="care-tag" key={key} to={`/shop?concern=${key}`}>{getConcernLabel(key, language)}</Link>)}</div>
        <ul className="product-benefits">{details.benefits.map((benefit, index) => <li key={index}><Check size={16}/><span>{benefit}</span></li>)}</ul>
        {!care.skinTypes.length && !care.concerns.length && !details.benefits.length && <p className="text-sm leading-7 text-muted-foreground">{details.description}</p>}
        <p className={`care-use-note${care.careType === "professional" ? " is-professional" : ""}`}><ShieldCheck size={16}/>{getCareTypeLabel(care.careType, language)}</p>
      </div>
      <div className="product-care-card">
        <h3><ListOrdered size={20}/>{care.careType === "accessory" ? textFor(language, "Как пользоваться", "How to use", "Nädip ulanmaly") : textFor(language, "Как наносить", "How to apply", "Nädip çalmaly")}</h3>
        <ol className="product-care-steps">{details.steps.map((step, index) => <li key={index}><span>{index + 1}</span><p>{step}</p></li>)}</ol>
        {details.frequency && <div className="product-care-frequency"><b>{textFor(language, "Когда применять", "When to use", "Haçan ulanmaly")}</b><p>{details.frequency}</p></div>}
      </div>
    </div>
    {details.precautions.length > 0 && <aside className="product-care-precautions"><h3>{textFor(language, "Перед применением", "Before use", "Ulanylmazdan öň")}</h3><ul>{details.precautions.map((note, index) => <li key={index}>{note}</li>)}</ul></aside>}
    <div className="product-care-footnote">
      <p>{textFor(language, "Следуйте маркировке вашей упаковки: инструкция может отличаться у разных версий средства.", "Follow your pack label: directions may differ between product versions.", "Gaplamanyň görkezmesine eýeriň: önümiň görnüşine görä ulanylyşy tapawutlanyp biler.")}</p>
      {care.sources.length > 0 && <details><summary>{textFor(language, "Источники информации", "Product information sources", "Önüm baradaky maglumatyň çeşmeleri")}</summary><ul>{care.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ArrowUpRight size={13}/></a></li>)}</ul></details>}
      {care.verification === "partial" && <Link to="/contact">{textFor(language, "Уточнить версию и инструкцию", "Confirm the version & instructions", "Görnüşini we görkezmesini anyklamak")} <ArrowUpRight size={13}/></Link>}
    </div>
  </section>;
}
