import { createHandler } from "./handler.ts";

Deno.serve(createHandler(
  Deno.env.get("SEND_SMS_HOOK_SECRET"),
  Deno.env.get("VEMONTES_SMSGATE"),
));
