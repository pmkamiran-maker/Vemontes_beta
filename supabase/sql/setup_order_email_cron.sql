-- Run only after the function is deployed and the secrets are configured.
-- Vault: order_email_cron_secret = same random value as ORDER_EMAIL_CRON_SECRET.
-- Vault: order_email_project_url = HTTPS project URL.
-- Never place actual credentials in Git.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
do $$
begin
  if not exists(select 1 from vault.decrypted_secrets where name='order_email_cron_secret' and length(decrypted_secret)>=32)
  or not exists(select 1 from vault.decrypted_secrets where name='order_email_project_url' and decrypted_secret like 'https://%') then
    raise exception 'Configure Vault secrets before scheduling';
  end if;
end $$;
select cron.schedule('vemontes-order-email-worker','* * * * *',
  $cron$
  select net.http_post(
    url := rtrim((select decrypted_secret from vault.decrypted_secrets where name='order_email_project_url' limit 1),'/') || '/functions/v1/order-email-worker',
    headers := jsonb_build_object('Content-Type','application/json','x-order-worker-secret',
      (select decrypted_secret from vault.decrypted_secrets where name='order_email_cron_secret' limit 1)),
    body := '{}'::jsonb, timeout_milliseconds := 60000
  );
  $cron$
);
