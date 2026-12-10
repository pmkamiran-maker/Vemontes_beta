import { useState, type ChangeEvent } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cleanGalleryUrls } from "@/data/imageGallery";
import type { Product } from "@/data/products";

const MAX_SIZE = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const BUCKET = "vemontes-gallery";

async function makeOptimizedImage(file: File): Promise<{ image: Blob; type: string; extension: string }> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const edge = 1600;
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No image renderer");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const webp = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.84));
      if (webp && webp.type === "image/webp" && webp.size <= MAX_SIZE) {
        return { image: webp, type: "image/webp", extension: "webp" };
      }
    } finally {
      bitmap.close();
    }
  } catch {
    // If the browser cannot decode the image, use the supported original.
  }
  if (file.size > MAX_SIZE) throw new Error("Файл больше 5 МБ. Сожмите фотографию.");
  return { image: file, type: file.type, extension: file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg" };
}

type Props = {
  product: Product;
  onChange: (images: string[]) => void;
};

export default function ProductGalleryEditor({ product, onChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(0);
  const photos = cleanGalleryUrls(product.gallery);
  const remaining = 12 - photos.length;

  const addFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (files.length > remaining) {
      setError(`Можно добавить ещё ${remaining} фотографий.`);
      return;
    }
    setError("");
    setAdded(0);
    setUploading(true);
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        if (!ACCEPTED.includes(file.type)) throw new Error("Поддерживаются JPG, PNG и WebP.");
        const optimized = await makeOptimizedImage(file);
        const path = `${product.slug}/${crypto.randomUUID()}.${optimized.extension}`;
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, optimized.image, {
          cacheControl: "31536000", contentType: optimized.type, upsert: false
        });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось загрузить фотографию.");
    } finally {
      if (uploaded.length) {
        onChange(cleanGalleryUrls([...photos, ...uploaded]));
        setAdded(uploaded.length);
      }
      setUploading(false);
    }
  };

  const remove = (index: number) => onChange(photos.filter((_, i) => i !== index));
  const move = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return <section className="mt-8 border-t border-border pt-8">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h3 className="font-display text-2xl">Фотогалерея товара</h3>
      <span className="text-xs text-muted-foreground">{photos.length} / 12 дополнительных фото</span>
    </div>
    <p className="mb-4 max-w-2xl text-sm leading-6 text-muted-foreground">
      Выбирайте фото точного товара. Проверьте объём и упаковку. Карусель покажет основную фотографию и эти снимки. Исходные фото Instagram сначала сохраните на устройство.
    </p>
    {photos.length > 0 && <div className="mb-5 flex flex-wrap gap-3">
      {photos.map((src, index) => <div key={src} className="w-[116px] border border-border bg-white p-2">
        <img src={src} alt={`Дополнительное фото ${index + 1}`} className="mb-2 aspect-square w-full object-contain" loading="lazy" decoding="async"
          onError={event => { event.currentTarget.src = "/placeholder.svg"; event.currentTarget.onerror = null; }} />
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => move(index, -1)} disabled={index === 0} title="Раньше" className="p-1 disabled:opacity-30"><ChevronLeft size={17}/></button>
          <button type="button" onClick={() => move(index, 1)} disabled={index === photos.length - 1} title="Позже" className="p-1 disabled:opacity-30"><ChevronRight size={17}/></button>
          <button type="button" onClick={() => remove(index)} title="Убрать фото" className="p-1"><Trash2 size={17}/></button>
        </div>
      </div>)}
    </div>}
    <label className={"inline-flex min-h-12 cursor-pointer items-center gap-3 border border-foreground px-5 py-3 text-sm " + (uploading || remaining === 0 ? "pointer-events-none opacity-50" : "")}>
      <ImagePlus size={18}/>
      {uploading ? "Загрузка фотографий…" : "Добавить фотографии"}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading || remaining === 0}
        onChange={event => void addFiles(event)} className="sr-only"/>
    </label>
    <p className="mt-3 text-xs text-muted-foreground">До 12 фото · JPG, PNG, WebP · 5 МБ каждое. Фото сжимаются до 1600 пикселей.</p>
    {added > 0 && <p role="status" className="mt-3 text-sm">Загружено: {added}. Нажмите «Сохранить товар» ниже.</p>}
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </section>;
}
