import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useCatalog } from "@/context/CatalogContext";
type Review = Tables<"product_reviews">;

export default function ReviewModeration() {
  const { products } = useCatalog();
  const [reviews,setReviews] = useState<Review[]>([]);
  const [busy,setBusy] = useState<string|null>(null);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(true);
  const reload = async () => {
    setLoading(true); setError("");
    const result=await supabase.from("product_reviews").select("*").eq("status","pending").order("created_at",{ascending:true}).limit(100);
    setLoading(false);
    if(result.error) setError("Не удалось загрузить отзывы.");
    else setReviews(result.data || []);
  };
  useEffect(() => { void reload(); }, []);
  const decide=async (id:string,status:"approved"|"rejected")=>{
    setBusy(id);setError("");
    const result=await supabase.from("product_reviews").update({status}).eq("id",id).select("id").single();
    if(result.error) setError("Не удалось изменить статус отзыва.");
    else setReviews(value=>value.filter(x=>x.id!==id));
    setBusy(null);
  };
  return <section className="my-10 border-b border-border pb-12">
    <div className="mb-6 flex items-center justify-between gap-4"><h2 className="font-display text-3xl">Модерация отзывов</h2><button type="button" onClick={() => void reload()} className="text-sm underline">Обновить</button></div>
    <p className="mb-5 text-sm text-muted-foreground">Новые отзывы не публикуются автоматически. Подтверждайте только подлинные сообщения.</p>
    {error && <p role="alert" className="mb-5 text-destructive">{error}</p>}
    {loading ? <p>Загрузка…</p> : reviews.length === 0 ? <p className="text-sm text-muted-foreground">Нет отзывов на проверке.</p> : null}
    <div className="space-y-5">{reviews.map(r => <article key={r.id} className="border border-border p-5">
      <div className="mb-3 flex flex-wrap items-center gap-3"><strong>{r.author_name}</strong><span className="text-sm">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span><span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("ru-RU")}</span></div>
      <p className="mb-3 text-sm font-semibold">{products.find(p=>p.slug===r.product_slug)?.nameRu ?? r.product_slug}</p>
      <p className="mb-5 whitespace-pre-wrap break-words text-sm leading-6">{r.body}</p>
      <div className="flex flex-wrap gap-3"><button disabled={busy===r.id} onClick={() => void decide(r.id,"approved")} className="min-h-11 bg-primary px-5 text-sm text-primary-foreground disabled:opacity-50">Опубликовать</button>
      <button disabled={busy===r.id} onClick={() => void decide(r.id,"rejected")} className="min-h-11 border border-border px-5 text-sm disabled:opacity-50">Отклонить</button></div>
    </article>)}</div>
  </section>;
}
