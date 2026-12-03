-- ============================================================
-- Update 6: Super admin / Admin / User roles, and access to more than one organisation
-- Paste into Supabase > SQL Editor and click Run. Safe to run more than once.
--
--   User        sees the portal for each organisation they're given (switches between them if more than one)
--   Admin       a user who can also manage documents, training, messages and *users* for their organisations
--   Super admin everything, in every organisation; the only role that can add organisations and make admins
--
-- profiles.company_id stays as "the organisation I'm looking at right now"; memberships says which ones
-- a person is allowed to look at. Existing admins become super admins.
-- ============================================================

-- ---------- Roles ----------
alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role = 'super_admin' where role = 'admin';
alter table public.profiles add constraint profiles_role_check check (role in ('client','admin','super_admin'));
alter table public.profiles add column if not exists invited_by uuid references public.profiles(id) on delete set null;

-- ---------- Which organisations each person can see ----------
create table if not exists public.memberships (
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, company_id)
);
insert into public.memberships (user_id, company_id)
  select id, company_id from public.profiles where company_id is not null
  on conflict do nothing;

-- ---------- Helper checks used by the access rules ----------
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;
create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false)
$$;
-- "Admin or super admin" (older pages use this)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin','super_admin') from public.profiles where id = auth.uid()), false)
$$;
-- Organisations I can open
create or replace function public.my_orgs()
returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.companies where public.is_super_admin()
  union
  select company_id from public.memberships where user_id = auth.uid()
$$;
-- Can I manage content and people in this organisation?
create or replace function public.can_manage(org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin()
      or (public.my_role() = 'admin' and exists (select 1 from public.memberships where user_id = auth.uid() and company_id = org))
$$;
-- Is this person in the organisation I'm looking at? (teammates on the report)
create or replace function public.in_my_company(person uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships where user_id = person and company_id = public.my_company())
$$;
-- Can I manage this person? Super admins: anyone. Admins: users (not admins) in one of their organisations.
create or replace function public.can_manage_user(person uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin()
      or (public.my_role() = 'admin'
          and (select role from public.profiles where id = person) = 'client'
          and exists (select 1 from public.memberships m where m.user_id = person and public.can_manage(m.company_id)))
$$;
grant execute on function public.my_role(), public.is_super_admin(), public.is_admin(), public.my_orgs(),
  public.can_manage(uuid), public.in_my_company(uuid), public.can_manage_user(uuid) to authenticated;

-- ---------- Access rules ----------
alter table public.memberships enable row level security;
drop policy if exists "memberships read" on public.memberships;
create policy "memberships read" on public.memberships for select to authenticated
  using (user_id = auth.uid() or company_id = public.my_company() or public.can_manage(company_id));
grant select on public.memberships to authenticated;
-- (memberships are only changed through admin_save_user() and the invite function below)

-- Organisations: see the ones you belong to; admins edit theirs; only super admins add new ones
drop policy if exists "own company" on public.companies;
drop policy if exists "my companies" on public.companies;
create policy "my companies" on public.companies for select to authenticated using (id in (select public.my_orgs()));
drop policy if exists "admin companies" on public.companies;
create policy "admin companies" on public.companies for all to authenticated
  using (public.can_manage(id)) with check (public.can_manage(id));

-- Profiles
drop policy if exists "see teammates" on public.profiles;
create policy "see teammates" on public.profiles for select to authenticated
  using (id = auth.uid() or company_id = public.my_company() or public.in_my_company(id));
drop policy if exists "admin profiles read" on public.profiles;
create policy "admin profiles read" on public.profiles for select to authenticated using (public.can_manage_user(id));
-- Anyone can switch which of *their* organisations they're looking at, but not change their own role
drop policy if exists "edit self" on public.profiles;
create policy "edit self" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role() and (company_id is null or company_id in (select public.my_orgs())));
-- Role and organisation changes for other people go through admin_save_user()
drop policy if exists "admin profiles write" on public.profiles;

-- Documents and lessons: admins only for their organisations
drop policy if exists "admin documents" on public.documents;
create policy "admin documents" on public.documents for all to authenticated
  using (public.can_manage(company_id)) with check (public.can_manage(company_id));
drop policy if exists "admin lessons" on public.lessons;
create policy "admin lessons" on public.lessons for all to authenticated
  using (public.can_manage(company_id)) with check (public.can_manage(company_id));

-- Chat to Penguin: your organisations, plus the ones you manage
drop policy if exists "conversations read" on public.conversations;
create policy "conversations read" on public.conversations for select to authenticated
  using (company_id in (select public.my_orgs()));
drop policy if exists "conversations insert" on public.conversations;
create policy "conversations insert" on public.conversations for insert to authenticated
  with check (created_by = auth.uid() and company_id in (select public.my_orgs()));
drop policy if exists "conversations update" on public.conversations;
create policy "conversations update" on public.conversations for update to authenticated
  using (company_id in (select public.my_orgs())) with check (company_id in (select public.my_orgs()));
drop policy if exists "messages read" on public.conversation_messages;
create policy "messages read" on public.conversation_messages for select to authenticated
  using (company_id in (select public.my_orgs()));
drop policy if exists "messages insert" on public.conversation_messages;
create policy "messages insert" on public.conversation_messages for insert to authenticated
  with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.company_id in (select public.my_orgs())));

-- ---------- New self sign-ups still land in Demo Client Co ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, company_id)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
          new.email,
          '00000000-0000-0000-0000-000000000001')
  on conflict (id) do nothing;
  insert into public.memberships (user_id, company_id)
  values (new.id, '00000000-0000-0000-0000-000000000001')
  on conflict do nothing;
  return new;
end $$;

-- ---------- People list for Settings → People & access ----------
-- Includes whether they've signed in yet (from the login system), only for people you can manage.
create or replace function public.admin_people()
returns table (id uuid, full_name text, email text, role text, company_id uuid, org_ids uuid[],
               created_at timestamptz, invited_at timestamptz, last_sign_in_at timestamptz, can_edit boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.email, p.role, p.company_id,
         coalesce(array(select m.company_id from public.memberships m where m.user_id = p.id), '{}'),
         p.created_at, u.invited_at, u.last_sign_in_at,
         (p.id <> auth.uid() and public.can_manage_user(p.id))
  from public.profiles p
  left join auth.users u on u.id = p.id
  where public.is_admin() and (p.id = auth.uid() or public.can_manage_user(p.id)
        or exists (select 1 from public.memberships m where m.user_id = p.id and public.can_manage(m.company_id)))
  order by p.full_name
$$;
grant execute on function public.admin_people() to authenticated;

-- ---------- Change someone's name, role and organisations ----------
-- Admins can only give the User role and only organisations they manage (other organisations the person
-- belongs to are left alone). Super admins can do anything except remove their own super admin role.
create or replace function public.admin_save_user(target uuid, new_name text, new_role text, new_orgs uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  me_super boolean := public.is_super_admin();
  org uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can change access.'; end if;
  if new_role not in ('client','admin','super_admin') then raise exception 'Unknown role.'; end if;
  if target = auth.uid() and new_role <> public.my_role() then raise exception 'You can''t change your own role.'; end if;
  if not me_super then
    if new_role <> 'client' then raise exception 'Only a super admin can make someone an admin.'; end if;
    if target <> auth.uid() and not public.can_manage_user(target) then
      raise exception 'You can only manage users in your organisations.';
    end if;
  end if;
  foreach org in array coalesce(new_orgs, '{}') loop
    if not public.can_manage(org) then raise exception 'You can''t give access to an organisation you don''t manage.'; end if;
  end loop;
  if new_role <> 'super_admin' and coalesce(array_length(new_orgs, 1), 0) = 0
     and not exists (select 1 from public.memberships m where m.user_id = target and not public.can_manage(m.company_id)) then
    raise exception 'Pick at least one organisation.';
  end if;

  -- Swap the organisations the caller manages; keep any others
  delete from public.memberships m where m.user_id = target and public.can_manage(m.company_id)
    and not (m.company_id = any(coalesce(new_orgs, '{}')));
  insert into public.memberships (user_id, company_id)
    select target, o from unnest(coalesce(new_orgs, '{}')) o on conflict do nothing;

  update public.profiles p set
    full_name = coalesce(nullif(trim(new_name), ''), p.full_name),
    role = new_role,
    company_id = case
      when new_role = 'super_admin' then p.company_id
      when p.company_id in (select company_id from public.memberships where user_id = target) then p.company_id
      else (select company_id from public.memberships where user_id = target order by created_at limit 1) end
  where p.id = target;
end $$;
grant execute on function public.admin_save_user(uuid, text, text, uuid[]) to authenticated;
