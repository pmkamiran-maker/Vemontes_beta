import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useCatalog } from "@/context/CatalogContext";
import { useLanguage } from "@/i18n";
import { getProductName } from "@/data/products";
import { textFor } from "@/lib/commerce";
import type { Tables } from "@/integrations/supabase/types";

type Review = Tables<"product_reviews">;
type Props = { productSlug?: string; mode?: "page" | "product" };
export default function CustomerReviews({ productSlug, mode = "page" }: Props) {
  const { user } = useAuth();
  const { products } = useCatalog();
  const { language } = useLanguage();
  const tr = (ru: string,en: string,tm: string) => textFor(language,ru,en,tm);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState("");
  const [success, setSuccess] = useState(false);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [selected, setSelected] = useState(productSlug || "");
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const availableProducts = products.filter(p => p.badge !== "sold-out");
  const selectedSlug = productSlug || selected;

  useEffect(() => { if (productSlug) setSelected(productSlug); }, [productSlug]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    const run = async () => {
      let query = supabase.from("product_reviews").select("*").eq("status", "approved").order("created_at", {ascending:false}).limit(60);
      if (productSlug) query = query.eq("product_slug", productSlug);
      const { data, error } = await query;
      if (!live) return;
      setReviews(data || []);
      setFailure(error ? tr("Не удалось загрузить отзывы.","Could not load reviews.","Synlary ýükläp bolmady.") : "");
      setLoading(false);
    };
    void run();
    return () => { live = false; };
  }, [productSlug,reload]);
  useEffect(() => {
    if (!user) { setMyReviews([]); return; }
    let live = true;
    void supabase.from("product_reviews").select("*").eq("user_id", user.id).then(({data}) => {
      if (live) setMyReviews(data || []);
    });
    return () => { live = false; };
  }, [user?.id,reload]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !selectedSlug || saving) return;
    setSaving(true); setFailure(""); setSuccess(false);
    const normalizedName = name.trim();
    const normalizedBody = body.trim();
    if (normalizedName.length < 2 || normalizedName.length > 70 || normalizedBody.length < 20 || normalizedBody.length > 1200) {
      setFailure(tr("Имя: 2–70 символов. Отзыв: 20–1200 символов.","Name: 2–70 characters. Review: 20–1200 characters.","At: 2–70 harp. Syn: 20–1200 harp."));
      setSaving(false);
      return;
    }
    const {error} = await supabase.from("product_reviews").insert({
      product_slug: selectedSlug, user_id: user.id, author_name: normalizedName, rating, body: normalizedBody
    });
    if (error) {
      setFailure(error.code === "23505" ? tr("Вы уже оставили отзыв об этом товаре.","You already reviewed this product.","Bu önüm barada eýýäm syn galdyrdyňyz.") : tr("Не удалось отправить отзыв. Попробуйте позже.","Could not submit the review. Please retry.","Syny iberip bolmady. Gaýtadan synanyşyň."));
    } else {
      setSuccess(true); setBody(""); setRating(5); setReload(value => value + 1);
    }
    setSaving(false);
  };
  const alreadyReviewed = myReviews.some(review => review.product_slug === selectedSlug);
  const ratings = reviews.length ? reviews.reduce((sum,r) => sum + r.rating, 0) / reviews.length : null;
  const productName = (slug:string) => {
    const p=products.find(p => p.slug === slug);
    return p ? getProductName(p,language) : slug;
  };
  return <section id="customer-reviews" className={mode === "product" ? "mt-16 border-t border-border pt-12" : "mx-auto max-w-6xl px-6 py-14 md:py-20"}>
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs uppercase tracking-[.2em] text-muted-foreground">VEMONTES</p><h2 className="mt-3 font-display text-4xl md:text-5xl">{tr("Отзывы покупателей","Customer reviews","Müşderileriň synlary")}</h2></div>
      <div className="text-right">
        <div className="flex items-center justify-end gap-2 text-xl"><Star className="h-5 w-5" fill={ratings ? "currentColor":"none"}/>{ratings?.toFixed(1) ?? "—"}</div>
        <p className="text-xs text-muted-foreground">{tr("Опубликованных отзывов","Published reviews","Çap edilen synlar")}: {reviews.length}{reviews.length === 60 ? "+" : ""}</p>
      </div>
    </div>
    {failure && <p role="alert" className="mb-5 border border-destructive p-3 text-sm">{failure}</p>}
    {loading ? <p className="text-muted-foreground">{tr("Загружаем отзывы…","Loading reviews…","Synlar ýüklenýär…")}</p> :
      reviews.length ? <div className="grid gap-5 md:grid-cols-2">{reviews.map(review => <article key={review.id} className="border border-border bg-background p-6">
        <div className="mb-4 flex justify-between gap-3"><strong className="text-sm">{review.author_name}</strong><span aria-label={tr("Оценка","Rating","Baha")+" "+review.rating+"/5"} className="flex gap-1">{Array.from({length:5}, (_,i) => <Star key={i} size={15} fill={i < review.rating ? "currentColor" : "none"}/>)}</span></div>
        {!productSlug && <Link className="mb-3 block text-xs underline" to={"/product/"+encodeURIComponent(review.product_slug)}>{productName(review.product_slug)}</Link>}
        <p className="break-words text-sm leading-7 text-muted-foreground">{review.body}</p>
        <p className="mt-4 text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString(language === "ru" ? "ru-RU" : "en-GB")}</p>
      </article>)}</div> : <p className="border-y border-border py-8 text-sm text-muted-foreground">{tr("Пока нет опубликованных отзывов. Станьте первым.","No published reviews yet. Be the first.","Entek çap edilen syn ýok. Ilkinji boluň.")}</p>}
    <div className="mt-14 border-t border-border pt-10">
      <h3 className="mb-5 font-display text-3xl">{tr("Оставить отзыв","Write a review","Syn galdyrmak")}</h3>
      {!user ? <p className="text-sm">{tr("Чтобы оставить отзыв, войдите в аккаунт.","Please sign in to write a review.","Syn galdyrmak üçin hasabyňyza giriň.")} <Link className="underline" to="/login" state={{from: productSlug ? "/product/"+productSlug : "/reviews"}}>{tr("Войти","Sign in","Girmek")}</Link></p> :
      <form onSubmit={submit} className="grid max-w-xl gap-5">
        {!productSlug && <label className="grid gap-2 text-sm">{tr("Товар","Product","Önüm")}<select required value={selected} onChange={e => {setSelected(e.target.value);setSuccess(false);}} className="w-full border border-border bg-background p-3">
          <option value="">{tr("Выберите товар","Choose a product","Önüm saýlaň")}</option>
          {availableProducts.map(p => <option key={p.slug} value={p.slug}>{getProductName(p,language)}</option>)}
        </select></label>}
        <label className="grid gap-2 text-sm">{tr("Ваше имя","Your name","Adyňyz")}<input required minLength={2} maxLength={70} value={name} onChange={e => setName(e.target.value)} autoComplete="name" className="border border-border bg-background p-3"/></label>
        <fieldset><legend className="mb-2 text-sm">{tr("Ваша оценка","Your rating","Bahaňyz")}</legend><div className="flex gap-2">{[1,2,3,4,5].map(n => <button key={n} type="button" onClick={() => setRating(n)} aria-label={tr("Оценка","Rating","Baha")+" "+n} aria-pressed={rating===n} className="min-h-11 min-w-11 border border-border p-2"><Star size={20} fill={n<=rating?"currentColor":"none"}/></button>)}</div></fieldset>
        <label className="grid gap-2 text-sm">{tr("Ваш отзыв","Your review","Synyňyz")}<textarea required minLength={20} maxLength={1200} rows={4} value={body} onChange={e => setBody(e.target.value)} className="border border-border bg-background p-3" placeholder={tr("Расскажите о вашем опыте использования.","Share your experience with this product.","Önümi ulanmak tejribäňizi ýazyň.")}/></label>
        {alreadyReviewed && <p className="text-sm text-muted-foreground">{tr("Вы уже отправили отзыв на этот товар.","You have already submitted a review for this product.","Bu önüm barada eýýäm syn iberdiňiz.")}</p>}
        {success && <p role="status" className="text-sm">{tr("Отзыв отправлен на проверку. Спасибо!","Your review was sent for moderation. Thank you!","Synyňyz barlag üçin iberildi. Sag boluň!")}</p>}
        <button type="submit" disabled={saving || !selectedSlug || alreadyReviewed} className="min-h-12 bg-primary px-7 py-3 text-sm text-primary-foreground disabled:opacity-50">{saving ? tr("Отправляем…","Submitting…","Iberilýär…") : tr("Отправить отзыв","Submit review","Syny ibermek")}</button>
        <p className="text-xs text-muted-foreground">{tr("Отзывы публикуются после проверки. Не указывайте личные данные.","Reviews are published after moderation. Do not include private information.","Synlar barlagdan soň çap edilýär. Şahsy maglumatlary ýazmaň.")}</p>
      </form>}
    </div>
  </section>;
}
