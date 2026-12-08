-- Production migrations install the cron job automatically.
-- This script restores the same gated schedule, without embedding credentials.
-- Configure Vault through its dashboard. Never paste credentials into Git.
-- Required secret names:
-- vemontes_order_worker_secret (64 hex chars, generate privately)
-- vemontes_order_project_url (the exact HTTPS Supabase project URL)
-- vemontes_order_admin_email (email of an independently verified admin account)
-- vemontes_order_resend_key (sending-only Resend API key)
-- vemontes_order_from (sender at a verified domain)
select cron.schedule('vemontes-order-email-worker','* * * * *','select private.kick_vemontes_order_mail();');
select name from vault.secrets where name in (
  'vemontes_order_worker_secret','vemontes_order_project_url','vemontes_order_admin_email',
  'vemontes_order_resend_key','vemontes_order_from'
) order by name;
