import { useState } from "react";
import { concernOptions, careTypeOptions, skinTypeOptions, type ProductCare } from "@/data/productCare";
import { getProductDescription, type Product } from "@/data/products";
import type { Language } from "@/i18n";

const fieldClass = "mt-2 w-full rounded-sm border border-border bg-background px-3 py-2 text-sm normal-case tracking-normal";

function LinesField({ label, values, onChange }: { label: string; values: string[]; onChange: (values: string[]) => void }) {
  return <label className="block text-sm font-medium">
    {label}
    <textarea
      className={fieldClass}
      rows={4}
      value={values.join("\n")}
      onChange={event => onChange(event.target.value.split("\n"))}
      onBlur={event => onChange(event.target.value.split("\n").map(line => line.trim()).filter(Boolean))}
    />
  </label>;
}

function emptyCare(product: Product): ProductCare {
  const locale = (language: Language) => ({
    description: getProductDescription(product, language),
    benefits: [], steps: [], precautions: [],
  });
  return {
    schemaVersion: 1,
    skinTypes: [], concerns: [], careType: "home", verification: "partial",
    locales: { ru: locale("ru"), en: locale("en"), tm: locale("tm") },
    sources: [],
  };
}

function safeSourceUrl(url: string) {
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export default function ProductCareEditor({ product, onChange }: { product: Product; onChange: (care: ProductCare) => void }) {
  const [locale, setLocale] = useState<Language>("ru");
  const [open, setOpen] = useState(false);
  const care = product.care;

  const updateLocale = (field: "benefits" | "steps" | "precautions" | "frequency", value: string[] | string | undefined) => {
    if (!care) return;
    onChange({ ...care, locales: { ...care.locales, [locale]: { ...care.locales[locale], [field]: value } } });
  };

  return <details onToggle={event => setOpen(event.currentTarget.open)} className="mt-8 rounded-sm border border-border bg-background/70">
    <summary className="cursor-pointer px-5 py-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
      Тип кожи, назначение и применение
      {!care && <span className="ml-2 font-normal text-muted-foreground">— ещё не заполнено</span>}
    </summary>
    {open && <div className="space-y-6 border-t border-border p-5">
      {!care ? <div className="space-y-3 text-sm">
        <p className="leading-6 text-muted-foreground">Добавьте свойства и инструкцию по данным с упаковки или от производителя. После заполнения нажмите «Сохранить товар».</p>
        <button type="button" onClick={() => onChange(emptyCare(product))} className="border border-foreground px-4 py-2 font-medium">Добавить сведения об уходе</button>
      </div> : <>
        <div className="grid gap-6 lg:grid-cols-2">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">Для какой кожи</legend>
            <div className="flex flex-wrap gap-2">
              <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border border-border px-3 py-2 text-sm">
                <input type="checkbox" checked={care.skinTypes.includes("all")} onChange={event => onChange({ ...care, skinTypes: event.target.checked ? ["all"] : [] })} />
                Все типы кожи
              </label>
              {skinTypeOptions.map(option => <label key={option.key} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border border-border px-3 py-2 text-sm">
                <input type="checkbox" checked={care.skinTypes.includes(option.key)} onChange={event => onChange({ ...care, skinTypes: event.target.checked ? [...care.skinTypes.filter(key => key !== "all"), option.key] : care.skinTypes.filter(key => key !== option.key) })} />
                {option.ru}
              </label>)}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold">Формат ухода
            <select value={care.careType} onChange={event => onChange({ ...care, careType: event.target.value as ProductCare["careType"] })} className={fieldClass}>
              {careTypeOptions.map(option => <option key={option.key} value={option.key}>{option.ru}</option>)}
            </select>
            <span className="mt-2 block text-xs font-normal leading-5 text-muted-foreground">Для профессиональных средств указывайте применение специалистом; домашнюю схему добавляйте только при наличии инструкции производителя.</span>
          </label>
        </div>
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Для чего</legend>
          <div className="flex flex-wrap gap-2">
            {concernOptions.map(option => <label key={option.key} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border border-border px-3 py-2 text-sm">
              <input type="checkbox" checked={care.concerns.includes(option.key)} onChange={event => onChange({ ...care, concerns: event.target.checked ? [...care.concerns, option.key] : care.concerns.filter(key => key !== option.key) })} />
              {option.ru}
            </label>)}
          </div>
        </fieldset>
        <div className="border-t border-border pt-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">Инструкция и свойства</p>
            <div className="flex gap-1" role="group" aria-label="Язык инструкции">
              {(["ru", "en", "tm"] as const).map(key => <button key={key} type="button" aria-pressed={locale === key} onClick={() => setLocale(key)} className={`min-h-10 min-w-12 border px-3 py-2 text-xs font-semibold ${locale === key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{key.toUpperCase()}</button>)}
            </div>
          </div>
          <p className="mb-4 text-xs leading-5 text-muted-foreground">Каждый пункт — с новой строки. Общее описание редактируется в поле «Описание {locale.toUpperCase()}» выше.</p>
          <div className="grid gap-5 lg:grid-cols-3">
            <LinesField label="Для чего и какой эффект" values={care.locales[locale].benefits} onChange={values => updateLocale("benefits", values)} />
            <LinesField label="Как применять и наносить" values={care.locales[locale].steps} onChange={values => updateLocale("steps", values)} />
            <LinesField label="Особенности и меры предосторожности" values={care.locales[locale].precautions} onChange={values => updateLocale("precautions", values)} />
          </div>
          <label className="mt-5 block text-sm font-medium">Когда и как часто
            <input className={fieldClass} value={care.locales[locale].frequency ?? ""} onChange={event => updateLocale("frequency", event.target.value || undefined)} />
          </label>
        </div>
        <div className="border-t border-border pt-5 text-sm">
          <p className="font-semibold">Источники: {care.verification === "verified" ? "проверены" : "подтверждены частично"}</p>
          {care.sources.length ? <ul className="mt-3 space-y-2">
            {care.sources.map((source, index) => {
              const url = safeSourceUrl(source.url);
              return <li key={`${source.url}-${index}`} className="break-words">{url ? <a href={url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{source.title || source.url}</a> : <span>{source.title || source.url}</span>}</li>;
            })}
          </ul> : <p className="mt-2 text-muted-foreground">Ссылки на источники ещё не добавлены.</p>}
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Изменения этого раздела сохраняются вместе с товаром кнопкой ниже. Статус проверки источников при редактировании не меняется.</p>
        </div>
      </>}
    </div>}
  </details>;
}
