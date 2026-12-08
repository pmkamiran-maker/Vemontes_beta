# Vemontes — registration and transactional order emails

## Production configuration: Gmail SMTP

Project: asauigcrqgwixrjaebqc. The outbox, Vault/cron, and Gmail SMTP migrations
are deployed. Worker v3 successfully completed a TLS SMTP handshake with
smtp.gmail.com:465 without sending mail. No Vercel relay or custom domain is needed.

The existing random worker secret, project URL, and verified administrator email
remain in Vault. Resend credentials are no longer used; revoke the exposed
Resend API key in its dashboard.

Create or use a dedicated Gmail sender owned by the store. Enable Google
two-step verification and generate a 16-character app password:
https://myaccount.google.com/apppasswords

In Supabase Vault (not the repository, not chat) create the following secrets:

| Name | Value |
| --- | --- |
| vemontes_order_smtp_user | Full Gmail address of the sender |
| vemontes_order_smtp_password | Gmail app password, not the normal account password |
| vemontes_order_smtp_enabled | Existing switch: keep false until verified, then owner changes it to true |

Only the privileged worker can read mail configuration. The admin recipient is
independent of the sender; the configured address must belong to a verified
administrator. Never store credentials in frontend VITE_ variables.

## Non-sending authentication check

With the first two values configured, keep the switch false. In the privileged
Supabase SQL editor run the following. It invokes the authenticated worker in
verify-only mode; it does not claim jobs, create messages or send mail.

```sql
select net.http_post(
 url:=(select rtrim(decrypted_secret,'/') from vault.decrypted_secrets where name='vemontes_order_project_url' limit 1)||'/functions/v1/order-email-worker?mode=verify',
 headers:=jsonb_build_object('Content-Type','application/json','x-order-worker-secret',(select decrypted_secret from vault.decrypted_secrets where name='vemontes_order_worker_secret' limit 1)),
 body:='{}'::jsonb, timeout_milliseconds:=35000
) as request_id;
```

Then inspect the response by substituting the returned request ID:

```sql
select status_code,content from net._http_response where id=YOUR_REQUEST_ID;
```

HTTP 200 with smtp_authenticated:true and mail_sent:false confirms
authentication only. The owner may then enable the switch and perform a test
order themselves. Pending orders are processed automatically when enabled; old
orders from before the outbox migration are not backfilled.

## Delivery and safety

The database creates two jobs per new order. The customer receipt contains the
order number and subtotal in RU/EN/TM, not private address or product details.
The verified administrator receives contacts, address, items, quantities and
TMT subtotal. Marketing opt-in does not block transactional receipts.

Cron checks every minute, and remains a no-op when disabled or missing required
credentials. SMTP verifies authentication before claiming jobs. It uses implicit
TLS, strict certificates, bounded connection timeouts, and Nodemailer 10.6.4.
A rolling internal cap of 100 accepted or uncertain messages per 24 hours helps
limit usage; Google's own limits and policies may be more restrictive.

SMTP is not an idempotent provider API. An atomic dispatch reservation prevents
ordinary duplicate processing. Definite temporary refusals can be retried.
An expired lease after dispatch or an ambiguous SMTP result is marked for
manual review, not blindly retried. Sent means SMTP acceptance, not inbox delivery.

```sql
select status,audience,count(*) from public.order_email_outbox group by status,audience;
select order_id,audience,status,attempts,last_error from public.order_email_outbox where status='failed';
select name from vault.secrets where name like 'vemontes_order_%' order by name;
```

## Other environments and Supabase Auth

Apply migrations in version order. Deploy order-email-worker (custom worker
secret authentication, verify_jwt=false). Create the project URL, random
64-character hexadecimal worker secret, verified admin recipient and SMTP
secrets in Vault. The migrations install the schedule. If necessary, restore it
with supabase/sql/setup_order_email_cron.sql.

For administrator setup, independently verify account ownership and assign
the exact UUID using the privileged admin SQL script. Do not assign admin roles
solely because a registration supplies an email address. Email/password
recovery SMTP settings in Supabase Authentication are separate from this
transactional-order worker. This configuration does not change those settings.

Use the isolated rollback tests for database validation and the verify-only
mode to check credentials. Do not use real customer orders as test data.
