-- QMP-AUDIT-001: API keys are organization credentials.
-- Remove permissive own-key policies that bypassed org-admin RBAC.

begin;

alter table public.api_keys enable row level security;

drop policy if exists "Members can read org api keys" on public.api_keys;
drop policy if exists "Org Admin can create api keys" on public.api_keys;
drop policy if exists "Org Admin can delete api keys" on public.api_keys;
drop policy if exists "Org Admin can update api keys" on public.api_keys;
drop policy if exists "api_keys_insert_own" on public.api_keys;
drop policy if exists "api_keys_select_own" on public.api_keys;
drop policy if exists "api_keys_update_own" on public.api_keys;
drop policy if exists "api_keys_select_org_admin" on public.api_keys;
drop policy if exists "api_keys_insert_org_admin" on public.api_keys;
drop policy if exists "api_keys_update_org_admin" on public.api_keys;
drop policy if exists "api_keys_delete_org_admin" on public.api_keys;

create policy "api_keys_select_org_admin"
on public.api_keys
for select
to authenticated
using (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

create policy "api_keys_insert_org_admin"
on public.api_keys
for insert
to authenticated
with check (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
  and created_by = auth.uid()
  and (user_id is null or user_id = auth.uid())
  and length(trim(name)) between 1 and 100
  and key_hash ~ '^[a-f0-9]{64}$'
  and key_prefix like 'qa\_%' escape '\'
  and is_active = true
  and revoked_at is null
  and coalesce(status, 'active') = 'active'
  and (expires_at is null or expires_at > now())
  and cardinality(scopes) > 0
  and scopes <@ array[
    'runs:read',
    'runs:write',
    'suites:read',
    'suites:write',
    'cases:read',
    'cases:write'
  ]::text[]
);

create policy "api_keys_update_org_admin"
on public.api_keys
for update
to authenticated
using (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
)
with check (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

create policy "api_keys_delete_org_admin"
on public.api_keys
for delete
to authenticated
using (
  exists (
    select 1
    from public.organization_members m
    where m.organization_id = api_keys.organization_id
      and m.user_id = auth.uid()
      and m.role in ('org_admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

create or replace function public.prevent_api_key_identity_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if new.organization_id is distinct from old.organization_id
    or new.created_by is distinct from old.created_by
    or new.user_id is distinct from old.user_id
    or new.key_hash is distinct from old.key_hash
    or new.key_prefix is distinct from old.key_prefix
    or new.prefix is distinct from old.prefix
    or new.key_last4 is distinct from old.key_last4
    or new.last_4 is distinct from old.last_4
    or new.scopes is distinct from old.scopes
    or new.expires_at is distinct from old.expires_at
    or new.created_at is distinct from old.created_at
  then
    raise exception 'API key identity fields are immutable'
      using errcode = '42501';
  end if;

  if old.revoked_at is not null
    and new.revoked_at is distinct from old.revoked_at
  then
    raise exception 'Revoked API keys cannot be resurrected'
      using errcode = '42501';
  end if;

  if coalesce(old.status, 'active') = 'revoked'
    and coalesce(new.status, 'active') <> 'revoked'
  then
    raise exception 'Revoked API keys cannot be resurrected'
      using errcode = '42501';
  end if;

  if coalesce(old.status, 'active') = 'grace'
    and coalesce(new.status, 'active') = 'active'
  then
    raise exception 'Grace API keys cannot return to active'
      using errcode = '42501';
  end if;

  if old.is_active = false and new.is_active = true then
    raise exception 'Inactive API keys cannot be reactivated'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_api_key_identity_change on public.api_keys;
create trigger prevent_api_key_identity_change
before update on public.api_keys
for each row
execute function public.prevent_api_key_identity_change();

revoke all on table public.api_keys from public, anon, authenticated;
grant select (
  id,
  organization_id,
  name,
  key_prefix,
  created_by,
  created_by_email,
  is_active,
  revoked_at,
  last_used_at,
  created_at,
  scopes,
  key_last4,
  expires_at,
  user_id,
  prefix,
  last_4,
  status,
  rotated_from_id,
  rotated_to_id,
  grace_ends_at
) on public.api_keys to authenticated;
grant insert, update, delete on public.api_keys to authenticated;
grant all on table public.api_keys to service_role;

revoke all on function public.prevent_api_key_identity_change() from public, anon;
grant execute on function public.prevent_api_key_identity_change()
  to authenticated, service_role;

commit;
