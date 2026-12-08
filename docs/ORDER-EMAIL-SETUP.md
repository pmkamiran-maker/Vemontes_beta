# Vemontes — registration and transactional order emails

## Production configuration

The Supabase project used by the ios-pwa storefront is asauigcrqgwixrjaebqc.
The outbox migration (20261208051946) and Vault/cron migration (20261208052157)
have been applied there, and order-email-worker has been deployed.
The database generates two jobs for each newly inserted order, with no backfill of historical orders.

Vault already contains the random worker secret, project URL, and verified administrator email.
**Complete the mail provider configuration** in the Supabase Vault dashboard:

| Name | Value |
| --- | --- |
| vemontes_order_resend_key | Resend API key, sending access only |
| vemontes_order_from | Vemontes <orders@YOUR_VERIFIED_DOMAIN> (use an actual verified sender) |

Do not put credentials into Git, VITE_ variables, frontend code or chat.
Use a Resend account/domain controlled by the store. Confirm DNS/domain verification in Resend.
The cron job checks every minute and makes no requests until the required Vault entries and pending jobs exist.
The worker refuses unauthorized requests and does not claim jobs if configuration is missing.
Keep these details separate from the hosted Supabase Auth email/password-recovery SMTP settings.

## Other environments

1. Apply the migrations in version order. Deploy order-email-worker with JWT verification disabled;
   it uses an independent 64-character random worker secret checked by a restricted server-only RPC.
   Supabase supplies SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the function.
2. In Vault create vemontes_order_worker_secret (64 lowercase hex characters generated securely),
   vemontes_order_project_url (exact HTTPS project URL), vemontes_order_admin_email (verified admin
   email), and the two provider values above. Do not expose these values to normal clients.
3. The migration installs the schedule automatically. If needed, restore it with
   supabase/sql/setup_order_email_cron.sql.
4. For admin setup, verify ownership independently, then apply
   supabase/sql/grant_admin_to_verified_account.sql with the matching UUID and email.
   Never grant admin just because a registration supplies a particular email.
5. Hosted Authentication settings are separate: keep Email provider enabled and set Confirm email
   off for direct customer registration only after securely provisioning the admin.
   Use strong admin credentials and MFA where available.
6. Run the SQL and unit tests in a test environment. The owner can place their own
   test order after provider configuration. Verify both inboxes and the outbox.

## Delivery and data handling

The worker reads committed order snapshots. Customer receipts contain order number and subtotal
in RU/EN/TM, with no address or private product list sent to an unverified inbox.
Administrator notices include contact details, address, products, quantities and TMT subtotal.
The marketing opt-in does not block transactional messages.
Independent jobs use leases, retry limits, and provider idempotency keys.
Sent means provider acceptance, not guaranteed inbox delivery.

Inspect without exposing credentials or customer data:

```sql
select status,audience,count(*) from public.order_email_outbox group by status,audience;
select order_id,audience,status,attempts,last_error from public.order_email_outbox where status='failed';
select name from vault.secrets where name like 'vemontes_order_%' order by name;
```

Do not blindly retry terminal failures. Review provider errors and the order status first.
