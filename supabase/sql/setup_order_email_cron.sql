-- Restores the existing gated SMTP schedule, without embedding any credentials.
-- Run the migrations before using this script.
-- Configure Vault through its dashboard. Never paste credentials into Git.
select cron.schedule('vemontes-order-email-worker','* * * * *','select private.kick_vemontes_order_mail();');
select name from vault.secrets where name in (
  'vemontes_order_worker_secret','vemontes_order_project_url','vemontes_order_admin_email',
  'vemontes_order_smtp_user','vemontes_order_smtp_password','vemontes_order_smtp_enabled'
) order by name;
