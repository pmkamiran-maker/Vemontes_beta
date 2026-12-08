import nodemailer from "npm:nodemailer@10.6.4";

export const SMTP_HOST = "smtp.gmail.com";
export const SMTP_PORT = 465;

// An intentionally conservative ASCII mailbox subset, one address only.
// Reject display names, lists, control characters and ambiguous address syntax.
export function smtpAddress(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 254) return false;
  const parts = value.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return local.length > 0 && local.length <= 64 &&
    /^[A-Za-z0-9.!#$%&'*+/=?^_|~-]+$/.test(local) &&
    !local.startsWith(".") && !local.endsWith(".") && !local.includes("..") &&
    domain.length <= 253 &&
    /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(domain);
}

export function appPassword(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s/g, "") : "";
}

export function gmailTransport(auth?: { user: string; pass: string }) {
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: true,
    ...(auth ? { auth } : {}),
    tls: { minVersion: "TLSv1.2", servername: SMTP_HOST, rejectUnauthorized: true },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    logger: false,
    debug: false,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}

// SMTP is not an idempotent API. Only a definite negative SMTP response
// or a clearly pre-envelope failure may be retried automatically.
export function classifySmtpError(error: unknown): { code: string; retry: boolean; uncertain: boolean } {
  const e = (error && typeof error === "object" ? error : {}) as {responseCode?: number; command?: string; code?: string};
  const response = Number(e.responseCode);
  if (Number.isInteger(response) && response >= 400 && response < 600) {
    return { code: "SMTP_REJECTED_" + response, retry: response < 500, uncertain: false };
  }
  if (["CONN", "EHLO", "HELO", "AUTH", "STARTTLS"].includes(String(e.command ?? "").split(" ")[0].toUpperCase())) {
    return { code: "SMTP_PRE_DELIVERY_FAILURE", retry: true, uncertain: false };
  }
  return { code: "SMTP_OUTCOME_UNKNOWN", retry: false, uncertain: true };
}
