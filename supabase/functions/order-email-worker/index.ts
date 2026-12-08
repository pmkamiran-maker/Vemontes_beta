import { createClient } from "npm:@supabase/supabase-js@2";
import { orderMessage, validEmail, type OrderMessageData } from "./messages.ts";

type Job = { id: string; order_id: string; audience: "customer" | "admin"; attempts: number; lease_id: string };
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
  // Service-role-only RPC checks the independent random worker secret before
  // returning mail configuration from encrypted Vault storage.
  const { data: config, error: configError } = await db.rpc("get_vemontes_order_mail_config", { p_secret: supplied });
  if (configError) return json({ error: "CONFIG_UNAVAILABLE" }, 503);
  if (!config) return json({ error: "UNAUTHORIZED" }, 401);
  const { api_key: apiKey, sender: from, admin_email: adminEmail } = config as {
    api_key?: string; sender?: string; admin_email?: string;
  };
  // Missing configuration does not claim jobs or consume retries.
  if (typeof apiKey !== "string" || !apiKey.trim() || typeof from !== "string" || !from.trim() ||
      typeof adminEmail !== "string" || !validEmail(adminEmail.trim()))
    return json({ error: "MAIL_NOT_CONFIGURED" }, 503);
  const { data, error } = await db.rpc("claim_order_email_jobs", { p_limit: 5 });
  if (error) return json({ error: "QUEUE_UNAVAILABLE" }, 503);
  const jobs = (data ?? []) as Job[];

  async function finish(job: Job, patch: Record<string, unknown>) {
    const { error } = await db.from("order_email_outbox").update({
      ...patch, lease_id: null, lease_until: null,
    }).eq("id", job.id).eq("status", "processing").eq("lease_id", job.lease_id);
    if (error) throw new Error("QUEUE_WRITE_FAILED");
  }
  async function fail(job: Job, code: string, permanent = false) {
    const terminal = permanent || job.attempts >= 8;
    const delay = Math.min(60, 2 ** Math.max(0, job.attempts - 1));
    await finish(job, { status: terminal ? "failed" : "pending", last_error: code,
      next_attempt_at: new Date(Date.now() + delay * 60_000).toISOString() });
    return terminal ? "failed" : "retry";
  }

  async function process(job: Job) {
    try {
      const { data: order, error: readError } = await db.from("orders")
        .select("order_number,subtotal,customer,items").eq("id", job.order_id).single();
      if (readError || !order) return await fail(job, "ORDER_READ_FAILED");
      const message = orderMessage(order as OrderMessageData, job.audience, adminEmail!);
      if (!validEmail(message.to)) return await fail(job, "INVALID_RECIPIENT", true);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json",
          "Idempotency-Key": "vemontes-order/" + job.id },
        body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
        signal: AbortSignal.timeout(15_000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.id) {
        const conflict = response.status === 409 && result?.name === "invalid_idempotent_request";
        const permanent = conflict || (response.status >= 400 && response.status < 500 &&
          ![401,403,408,409,429].includes(response.status));
        return await fail(job, "MAIL_HTTP_" + response.status, permanent);
      }
      await finish(job, { status: "sent", sent_at: new Date().toISOString(),
        provider_id: String(result.id), last_error: null });
      return "sent";
    } catch {
      // Never log PII. A retry uses the same provider idempotency key.
      return await fail(job, "MAIL_OR_QUEUE_ERROR").catch(() => "retry");
    }
  }
  const outcomes = await Promise.all(jobs.map(process));
  return json({ claimed: jobs.length, accepted: outcomes.filter(x => x === "sent").length,
    retry: outcomes.filter(x => x === "retry").length, failed: outcomes.filter(x => x === "failed").length });
});
