import { session } from "./session.ts";
import { createHandler } from "./handler.ts";

Deno.serve(createHandler(
  Deno.env.get("SEND_SMS_HOOK_SECRET"),
  Deno.env.get("VEMONTES_SMSGATE"),
  fetch,
  seed => session(seed, Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""),
));
