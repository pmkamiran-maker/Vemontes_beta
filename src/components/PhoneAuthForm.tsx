import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { tmPhone } from "@/lib/phoneAuth";
import { textFor } from "@/lib/commerce";

type Props = {
  mode: "login" | "register";
  labelClass: string;
  inputClass: string;
  busy: boolean;
  setBusy: (value: boolean) => void;
  retryAt: number;
  setRetryAt: (value: number) => void;
};

export default function PhoneAuthForm({ mode, labelClass, inputClass, busy, setBusy, retryAt, setRetryAt }: Props) {
  const { language, t } = useLanguage();
  const tr = (ru: string, en: string, tm: string) => textFor(language, ru, en, tm);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const locked = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);
  const remaining = Math.max(0, Math.ceil((retryAt - now) / 1000));

  useEffect(() => {
    if (!retryAt) return;
    const id = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= retryAt) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [retryAt]);
  useEffect(() => { if (sentTo) codeInput.current?.focus(); }, [sentTo]);

  const retryLater = tr("Слишком много запросов. Повторите позже.", "Too many requests. Try again later.", "Talaplaryň sany köp. Soňrak synanyşyň.");
  const unavailable = tr("Не удалось связаться с сервисом SMS. Попробуйте позже.", "SMS service unavailable. Try again later.", "SMS hyzmaty elýeterli däl. Soňrak synanyşyň.");
  const invalidCode = tr("Код неверный или устарел. Проверьте SMS или запросите новый код.", "Incorrect or expired code. Check your SMS or request a new code.", "Kod nädogry ýa-da möhleti gutardy. SMS-i barlaň ýa-da täze kod soraň.");
  const resend = tr("Отправить ещё раз", "Resend code", "Täzeden iber");
  const countdown = tr("Повтор через", "Resend in", "Gaýtadan ibermek üçin") + " " + remaining + " " + tr("с", "s", "sek");

  async function requestCode() {
    if (locked.current || busy || Date.now() < retryAt) return;
    const target = sentTo || tmPhone(phone);
    if (mode === "register" && !name.trim()) {
      setError(tr("Укажите имя.", "Enter your name.", "Adyňyzy giriziň."));
      return;
    }
    if (!target) {
      setError(tr("Введите 8 цифр номера после +993.", "Enter the 8 digits after +993.", "+993-den soň 8 sany san giriziň."));
      return;
    }
    setError("");
    locked.current = true;
    setBusy(true);
    try {
      const result = await supabase.auth.signInWithOtp({
        phone: target,
        options: {
          channel: "sms",
          shouldCreateUser: mode === "register",
          ...(mode === "register" && { data: { full_name: name.trim(), email_notifications: false } }),
        },
      });
      if (result.error && result.error.status !== 429) {
        setError(tr("Не удалось отправить код. Проверьте номер и способ входа или попробуйте позже.", "Couldn't send the code. Check your number and sign-in method or try again later.", "Kod iberilmedi. Belgini we giriş usulyny barlaň ýa-da soňrak synanyşyň."));
        return;
      }
      const start = Date.now();
      setNow(start);
      setRetryAt(start + 60_000);
      if (result.error) { setError(retryLater); return; }
      setSentTo(target);
      setCode("");
    } catch {
      setError(unavailable);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!sentTo) return requestCode();
    if (locked.current || busy) return;
    if (!/^\d{6}$/.test(code)) { setError(invalidCode); return; }
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      // AuthProvider handles the session and AuthPage restores the original destination.
      const { data, error } = await supabase.auth.verifyOtp({ phone: sentTo, token: code, type: "sms" });
      if (error || !data.session) setError(error?.status === 429 ? retryLater : invalidCode);
    } catch {
      setError(unavailable);
    } finally {
      setCode("");
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {sentTo ? (
        <>
          <div className="space-y-2 text-sm">
            <p role="status">{tr("Введите код из SMS для", "Enter the SMS code for", "SMS koduny giriziň")} <bdi>{sentTo}</bdi></p>
            <button className="text-xs underline underline-offset-4" type="button" disabled={busy}
              onClick={() => { setSentTo(""); setCode(""); setError(""); }}>
              {tr("Изменить номер", "Change number", "Belgini üýtget")}
            </button>
          </div>
          <div>
            <label htmlFor="otp" className={labelClass}>{tr("Код из SMS", "SMS code", "SMS kody")}</label>
            <input id="otp" ref={codeInput} className={inputClass + " tracking-[0.3em]"} autoComplete="one-time-code"
              inputMode="numeric" pattern="[0-9]{6}" value={code} readOnly={busy} placeholder="000000"
              onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          </div>
        </>
      ) : (
        <>
          {mode === "register" && <div>
            <label htmlFor="phoneName" className={labelClass}>{t("name")}</label>
            <input id="phoneName" className={inputClass} autoComplete="name" maxLength={80}
              value={name} readOnly={busy} onChange={e => setName(e.target.value)} />
          </div>}
          <div>
            <label htmlFor="phone" className={labelClass}>{tr("Телефон", "Phone", "Telefon")}</label>
            <input id="phone" className={inputClass} type="tel" autoComplete="tel" inputMode="tel" maxLength={24}
              value={phone} readOnly={busy} onChange={e => setPhone(e.target.value)} placeholder="+993 65 12 34 56" />
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {tr("Отправим на ваш номер одноразовый код из 6 цифр.", "We'll text a one-time 6-digit code to this number.", "Şu belgä bir gezeklik 6 sanly kod ibereris.")}
            </p>
          </div>
        </>
      )}
      {error && <p role="alert" className="border-l-2 border-destructive pl-4 text-sm leading-6 text-destructive">{error}</p>}
      <button type="submit" disabled={busy || (sentTo ? code.length !== 6 : remaining > 0)}
        className="inline-flex h-12 w-full items-center justify-center gap-3 bg-primary px-4 text-[10px] font-medium uppercase tracking-[0.16em] text-primary-foreground disabled:opacity-50">
        {busy ? t("wait") : sentTo ? tr("Подтвердить", "Verify code", "Tassykla") : remaining ? countdown : tr("Получить код", "Send code", "Kod al")}
        <ArrowRight className="h-4 w-4" />
      </button>
      {sentTo && <button type="button" className="block w-full text-center text-xs underline underline-offset-4 disabled:text-muted-foreground disabled:no-underline"
        disabled={busy || remaining > 0} onClick={requestCode}>{remaining ? countdown : resend}</button>}
    </form>
  );
}
