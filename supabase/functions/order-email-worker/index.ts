import { createClient } from "npm:@supabase/supabase-js@2";
import { orderMessage, type OrderMessageData } from "./messages.ts";
import { appPassword, classifySmtpError, gmailTransport, smtpAddress } from "./smtp.ts";

type Job = { id: string; order_id: string; audience: "customer" | "admin"; attempts: number; lease_id: string };
type MailConfig = { smtp_user?: string; smtp_password?: string; admin_email?: string; smtp_enabled?: boolean };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async req => {
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);
  const supplied = req.headers.get("x-order-worker-secret") || "";
  if (!/^[0-9a-f]{64}$/.test(supplied)) return json({ error: "UNAUTHORIZED" }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "WORKER_NOT_CONFIGURED" }, 503);
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: rawConfig, error: configError } = await db.rpc("get_vemontes_order_mail_config", { p_secret: supplied });
  if (configError) return json({ error: "CONFIG_UNAVAILABLE" }, 503);
  if (!rawConfig) return json({ error: "UNAUTHORIZED" }, 401);
  const config = rawConfig as MailConfig;

  // A credential-free network probe. verify() uses a TLS SMTP handshake/EHLO,
  // never MAIL FROM, RCPT TO or DATA. Only the authenticated worker can invoke it.
  if (new URL(req.url).searchParams.get("mode") === "probe") {
    const probe = gmailTransport();
    try {
      await probe.verify();
      return json({ smtp_connected: true, mail_sent: false, port: 465 });
    } catch (e) {
      const safeCode = typeof e === "object" && e !== null && "code" in e ? String(e.code) : "";
      return json({ smtp_connected: false, mail_sent: false,
        error: /^[A-Z0-9_]{1,32}$/.test(safeCode) ? safeCode : "SMTP_CONNECT_FAILED", port: 465 }, 503);
    } finally { probe.close(); }
  }

  const user = config.smtp_user?.trim();
  const pass = appPassword(config.smtp_password);
  const adminEmail = config.admin_email?.trim();
  if (!smtpAddress(user) || !/^[A-Za-z0-9]{16}$/.test(pass) || !smtpAddress(adminEmail))
    return json({ error: "SMTP_NOT_CONFIGURED" }, 503);
  const transport = gmailTransport({ user, pass });

  // Auth-only diagnostic works before activation. No email is composed or sent.
  const verifyOnly = new URL(req.url).searchParams.get("mode") === "verify";
  if (!verifyOnly && config.smtp_enabled !== true) { transport.close(); return json({ error: "SMTP_DISABLED" }, 503); }
  try {
    await transport.verify();
  } catch {
    transport.close();
    return json({ error: "SMTP_AUTH_OR_CONNECTION_FAILED", mail_sent: false }, 503);
  }
  if (verifyOnly) { transport.close(); return json({ smtp_authenticated: true, mail_sent: false }); }

  const { data, error } = await db.rpc("claim_order_email_jobs", { p_limit: 2 });
  if (error) { transport.close(); return json({ error: "QUEUE_UNAVAILABLE" }, 503); }
  const jobs = (data ?? []) as Job[];

  async function finish(job: Job, patch: Record<string, unknown>) {
    const { data, error } = await db.from("order_email_outbox").update({
      ...patch, lease_id: null, lease_until: null,
    }).eq("id", job.id).eq("status", "processing").eq("lease_id", job.lease_id).select("id").maybeSingle();
    if (error || !data) throw new Error("QUEUE_WRITE_FAILED");
  }
  async function fail(job: Job, code: string, permanent = false, uncertain = false) {
    const terminal = permanent || uncertain || job.attempts >= 8;
    const delay = Math.min(60, 2 ** Math.max(0, job.attempts - 1));
    await finish(job, { status: terminal ? "failed" : "pending", last_error: code,
      ...(uncertain ? {} : { smtp_dispatch_started_at: null }),
      next_attempt_at: new Date(Date.now() + delay * 60_000).toISOString() });
    return terminal ? "failed" : "retry";
  }

  async function process(job: Job): Promise<string> {
    // Read the canonical order, never accept recipients or message bodies from HTTP.
    let message: ReturnType<typeof orderMessage>;
    try {
      const { data: order, error: readError } = await db.from("orders")
        .select("order_number,subtotal,customer,items").eq("id", job.order_id).single();
      if (readError || !order) return await fail(job, "ORDER_READ_FAILED");
      message = orderMessage(order as OrderMessageData, job.audience, adminEmail!);
      if (!smtpAddress(message.to)) return await fail(job, "INVALID_RECIPIENT", true);
    } catch {
      return await fail(job, "ORDER_READ_FAILED").catch(() => "retry");
    }
    // Mark a dispatch before SMTP. A lost response after DATA is NOT safe to retry.
    const { data: reserved, error: reserveError } = await db.rpc("reserve_order_email_smtp_dispatch", {
      p_job_id: job.id, p_lease_id: job.lease_id,
    });
    if (reserveError) return "retry"; // lease expires; never send without a reservation
    if (reserved === "daily_limit") {
      await finish(job, { status: "pending", attempts: Math.max(0, job.attempts - 1),
        last_error: "SMTP_DAILY_LIMIT", next_attempt_at: new Date(Date.now() + 15 * 60_000).toISOString() }).catch(() => {});
      return "deferred";
    }
    if (reserved !== "reserved") return "retry";
    const messageId = "<vemontes-order." + job.id + "@gmail.com>";
    try {
      const info = await transport.sendMail({
        from: { name: "VEMONTES", address: user! },
        to: { name: "", address: message.to },
        envelope: { from: user!, to: [message.to] },
        subject: message.subject, text: message.text, messageId,
        disableFileAccess: true, disableUrlAccess: true,
      });
      if (!Array.isArray(info.accepted) || info.accepted.length !== 1) {
        return await fail(job, "SMTP_OUTCOME_UNKNOWN", true, true).catch(() => "review");
      }
    } catch (e) {
      const decision = classifySmtpError(e);
      return await fail(job, decision.code, !decision.retry, decision.uncertain).catch(() => "review");
    }
    // Never clear a dispatch marker if the SMTP server has already accepted the mail.
    try {
      await finish(job, { status: "sent", sent_at: new Date().toISOString(), provider_id: messageId, last_error: null });
      return "sent";
    } catch {
      return "review";
    }
  }

  try {
    const outcomes = await Promise.all(jobs.map(job => process(job).catch(() => "review")));
    return json({ claimed: jobs.length, accepted: outcomes.filter(x => x === "sent").length,
      retry: outcomes.filter(x => x === "retry" || x === "deferred").length,
      review: outcomes.filter(x => x === "review").length, failed: outcomes.filter(x => x === "failed").length });
  } finally { transport.close(); }
});
