# Vemontes — registration and transactional order emails

## Status and deployment order

GitHub / Vercel deployment alone does not change the hosted Supabase Auth settings, apply SQL, or deploy edge functions.

1. First securely create or verify the intended administrator's account. Keep email confirmation enabled while establishing ownership, or use an independently verified Google sign-in / privileged account provisioning. Record the exact UUID. Never grant admin based solely on an email supplied at registration. Apply `supabase/sql/grant_admin_to_verified_account.sql` after replacing both placeholders in the SQL editor. Existing admin roles are not silently revoked.
2. In hosted Authentication → Sign In / Providers → Email, turn off **Confirm email**. The local configuration already disables confirmations. Ordinary registration automatically signs the user in when Supabase returns a session. The fallback UI remains truthful if hosted settings still require confirmation. Consider CAPTCHA and rate limits before disabling confirmation; an unverified email is not proof of mailbox ownership. For admin accounts, use strong credentials and MFA where configured.
3. Apply `supabase/migrations/20261208000100_order_email_outbox.sql`. Check the target project and schema first. Only newly inserted orders enqueue notifications; retries of the same checkout request do not create more jobs.
4. Choose a verified sender domain in Resend. In Edge Function Secrets configure `RESEND_API_KEY`, `ORDER_EMAIL_FROM` (e.g. `Vemontes <orders@YOUR_VERIFIED_DOMAIN>`), `ORDER_ADMIN_EMAIL` (the owner's requested administrative recipient), and `ORDER_EMAIL_CRON_SECRET` (a unique random secret, at least 32 characters). Keep the actual recipient and credentials server-side; never use VITE_ variables or commit them. Supabase supplies SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on hosted functions.
5. Deploy the edge function: `supabase functions deploy order-email-worker --project-ref asauigcrqgwixrjaebqc --no-verify-jwt`. The worker authenticates every request using a separate secret and rejects other methods. If this is a Lovable-managed project, use its supported Cloud deployment interface instead.
6. In Vault set `order_email_cron_secret` to the same worker secret and `order_email_project_url` to the exact project URL. Apply `supabase/sql/setup_order_email_cron.sql` to schedule the worker every minute.
7. Run the checkout SQL tests in an appropriate test database and the unit tests. They perform no real mail sends. After configuration, the owner can create a real test order using their own inbox, then check both receipts and the outbox. Do not place orders on behalf of the owner without permission.

## Delivery and data handling

The database transaction creates two jobs (customer and admin). The worker reads only the committed order snapshot, never caller-supplied email content. Customer email contains order number and subtotal only, in RU/EN/TM; private contact details and product list stay out of the unverified inbox. The administrator email contains contact details, delivery address, products, quantities and TMT subtotal. The customer marketing opt-in is not used to block order notifications.

Independent jobs retry on transient failures. A unique order/audience constraint, claim leases and the provider idempotency key avoid ordinary duplicate notifications. Retry window is capped below 24 hours; terminal jobs require operator review, not blind replay. "Sent" means accepted by the mail provider, not guaranteed inbox delivery.

Inspect delivery without exposing customer data:
```sql
select status, audience, count(*) from public.order_email_outbox group by status, audience;
select order_id, audience, status, attempts, last_error from public.order_email_outbox where status='failed';
```

No credentials, database changes, real email messages or delivery tests are performed by merely committing these files.
