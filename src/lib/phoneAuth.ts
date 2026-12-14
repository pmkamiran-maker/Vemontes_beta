// Turkmen numbers contain eight digits after +993. Never guess a country from a foreign prefix.
export function tmPhone(raw: string): string | null {
  const compact = raw.trim().replace(/[\s()-]/g, "");
  const match = /^(?:\+?993|8)?(\d{8})$/.exec(compact);
  return match ? "+993" + match[1] : null;
}

export function confirmedPhone(user?: { phone?: string; phone_confirmed_at?: string } | null) {
  return user?.phone_confirmed_at && user.phone ? tmPhone(user.phone) ?? "" : "";
}

export async function smsAvailable(signal: AbortSignal): Promise<boolean> {
  const base = import.meta.env.VITE_SUPABASE_URL;
  try {
    const status = await fetch(base + "/functions/v1/vemontes-sms/status", { signal, cache: "no-store" });
    if (!status.ok || (await status.json()).available !== true) return false;
    const settings = await fetch(base + "/auth/v1/settings", {
      signal,
      cache: "no-store",
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    });
    if (!settings.ok) return false;
    const auth = await settings.json();
    return auth.external?.phone === true && auth.phone_autoconfirm === false;
  } catch {
    return false;
  }
}
