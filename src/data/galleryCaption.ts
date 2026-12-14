import type { Language } from "@/i18n";
import type { Product } from "./products";
import { getInstagramGalleryCaption } from "./instagramGallery";
import photoNotes from "./galleryNotes.json";

type Photo = Pick<Product, "slug" | "image" | "imageKind" | "isFamilyPhoto">;
const notes: Record<string, Record<string, string>> = photoNotes;

// Notes follow the photo when an editor reorders it. The same image can show
// the exact product in one listing and a different size in another.
export function photoNote(product: Photo, url: string) {
  const note = notes[product.slug]?.[url];
  if (note) return note;
  if (url === product.image && product.isFamilyPhoto) return "family";
  return undefined;
}

export function galleryCaption(product: Photo, url: string, name: string, language: Language) {
  const instagram = getInstagramGalleryCaption(url, name, language);
  if (instagram) return instagram;
  const label = (ru: string, en: string, tm: string) => ({ ru, en, tm })[language];
  const note = photoNote(product, url);
  switch (note) {
    case "archive":
      return label("Упаковка из архивного каталога HUBISLAB. Оформление может отличаться.",
        "Packaging from the HUBISLAB archive. The current design may differ.",
        "HUBISLAB-yň arhiw katalogyndaky gaplama. Häzirki görnüşi tapawutlanyp biler.");
    case "pack":
      return label("Упаковка из каталога поставщика.", "Packaging from the supplier’s catalogue.", "Üpjün edijiniň katalogyndaky gaplama.");
    case "generated":
      return label("Иллюстрация создана с помощью ИИ. Маркировку смотрите на оригинальном фото.",
        "AI-generated illustration. See the original photo for the product label.",
        "Şekil emeli aň arkaly döredildi. Bellikleri asyl suratdan barlaň.");
    case "group":
      return label(
        `На фото несколько средств или вариантов упаковки. Вы выбрали «${name}».`,
        `This photo shows several products or pack sizes. You selected ${name}.`,
        `Suratda birnäçe önüm ýa-da gaplama görnüşi bar. Saýlan önümiňiz — ${name}.`,
      );
    case "family":
      return label(
        `На фото показана линейка. Упаковка может отличаться. Вы выбрали «${name}».`,
        `Range photo. Packaging may vary. You selected ${name}.`,
        `Önüm tapgyrynyň suraty. Gaplama tapawutlanyp biler. Saýlan önümiňiz — ${name}.`,
      );
    case "sample":
      return label(
        `На фото полноразмерное средство. В заказ входит пробник «${name}».`,
        `Full-size product shown. Your order is for a sample of ${name}.`,
        `Suratda doly ölçegli önüm görkezilýär. Sargyda ${name} önüminiň synag nusgasy girýär.`,
      );
    case "illustration":
      return label("Иллюстрация из каталога магазина. Вид упаковки может отличаться.",
        "Store catalogue illustration. The packaging may differ.",
        "Dükanyň katalogyndaky şekil. Gaplamanyň görnüşi tapawutlanyp biler.");
    case "refill":
      return label(`Пример использования кушона. Вы выбрали сменный блок «${name}» без футляра.`,
        `Cushion application example. You selected the ${name} refill without a compact.`,
        `Kuşonyň ulanylyşy. Siz daşky gapsyz ${name} çalşylýan blogyny saýladyňyz.`);
    case "kit":
      return label("Показано отдельное средство линии. Размеры в наборе могут отличаться.",
        "Individual product from the range. Sizes in the kit may differ.",
        "Tapgyrdan aýratyn önüm görkezilýär. Toplumdaky ölçegler tapawutlanyp biler.");
    case "pad":
      return label("Пример использования. Тонер продаётся отдельно.",
        "Application example. Toner sold separately.", "Ulanylyş mysaly. Toner aýratyn satylýar.");
    default:
      if (url === product.image && product.imageKind === "pending") {
        return label("Фото товара уточняется", "Product photo pending", "Önümiň suraty anyklanýar");
      }
      return undefined;
  }
}
