-- Execute only after provisioning an account whose ownership was independently verified.
-- Do not grant a role automatically based on email (especially with email autoconfirm).
-- Replace both placeholders in the privileged SQL editor, not in Git.
do $$
declare
  chosen_id uuid := '00000000-0000-0000-0000-000000000000';
  expected_email text := 'REPLACE_WITH_ADMIN_EMAIL';
  changed integer;
begin
  if chosen_id='00000000-0000-0000-0000-000000000000' or expected_email='REPLACE_WITH_ADMIN_EMAIL' then
    raise exception 'Replace both placeholders after securely provisioning the admin account';
  end if;
  update public.profiles p set role='admin'
    from auth.users u
    where p.id=chosen_id and u.id=p.id and lower(u.email)=lower(expected_email)
      and u.email_confirmed_at is not null;
  get diagnostics changed = row_count;
  if changed<>1 then raise exception 'Expected exactly one confirmed matching profile'; end if;
end $$;
