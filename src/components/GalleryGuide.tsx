import { useLanguage } from "@/i18n";
import { textFor } from "@/lib/commerce";
import type { Product } from "@/data/products";

// A single-photo listing gets a labelled reading panel, never a duplicate
// photograph. Use the editable care content in the current language.
export default function GalleryGuide({ product }: { product: Product }) {
  const { language } = useLanguage();
  const steps = product.care?.locales[language].steps ?? [];
  return <div className="flex h-full flex-col justify-center bg-neutral-50 px-[17%] text-left text-neutral-900">
    <div className="max-h-[78%] overflow-y-auto" tabIndex={0}>
      <p className="text-[10px] font-semibold uppercase tracking-[.15em] text-neutral-500">{product.brand}</p>
      <h3 className="mt-1 text-lg font-medium tracking-tight md:text-2xl">
        {textFor(language, "Краткая памятка", "Quick guide", "Gysgaça görkezme")}
      </h3>
      <ol className="mt-3 space-y-3">
        {steps.slice(0, 2).map((step, i) => <li key={i} className="flex gap-2 border-t border-neutral-300 pt-2 text-xs leading-relaxed sm:text-base">
          <span className="tabular-nums text-neutral-500">0{i + 1}</span>
          <span>{step}</span>
        </li>)}
      </ol>
    </div>
  </div>;
}
