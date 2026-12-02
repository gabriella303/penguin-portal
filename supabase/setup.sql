-- ============================================================
-- The Penguin Group Client Portal - database setup
-- Paste this whole file into Supabase > SQL Editor and click Run.
-- Safe to run more than once.
-- ============================================================

-- ---------- Tables ----------
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  implementer_name text,
  implementer_email text,
  drive_folder_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  company_id uuid references public.companies(id) on delete set null,
  weekly_report boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  category text not null,            -- 'SOPs', 'Process maps', 'System guides'
  title text not null,
  version text default '1.0',
  updated_on date default current_date,
  purpose text,
  drive_url text,                    -- link to the Google Doc in the client's Drive folder
  pdf_url text,
  sort int default 0
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  category text not null,            -- 'Getting started', 'Day-to-day'
  title text not null,
  length text,
  about text,
  video_url text,                    -- YouTube / Loom / Drive link
  guide_url text,
  reference_url text,
  related_document_id uuid references public.documents(id) on delete set null,
  sort int default 0
);

-- Every user is in a company. This returns the signed-in user's company.
create or replace function public.my_company()
returns uuid language sql stable security definer set search_path = public as $$
  select company_id from public.profiles where id = auth.uid()
$$;

create table if not exists public.lesson_progress (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  company_id uuid default public.my_company() references public.companies(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  note text,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  chat_id uuid not null references public.chats(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ---------- Demo client + sample content (from the blueprint) ----------
insert into public.companies (id, name, implementer_name, implementer_email)
values ('00000000-0000-0000-0000-000000000001', 'Demo Client Co', 'Your Implementer', 'info@thepenguin.group')
on conflict (id) do nothing;

insert into public.documents (id, company_id, category, title, version, updated_on, purpose, sort) values
 ('00000000-0000-0000-0001-000000000001','00000000-0000-0000-0000-000000000001','SOPs','SOP: New Client Onboarding','1.0','2026-11-10','Shows your team every step from signed contract to a fully set-up client, and who owns each step.',1),
 ('00000000-0000-0000-0001-000000000002','00000000-0000-0000-0000-000000000001','SOPs','SOP: Weekly Reporting','1.1','2026-11-14','Explains how the weekly report is produced, where the numbers come from and when it goes out.',2),
 ('00000000-0000-0000-0001-000000000003','00000000-0000-0000-0000-000000000001','SOPs','SOP: Invoicing and Payments','1.0','2026-11-18','Covers how invoices are raised, followed up and marked as paid in the system.',3),
 ('00000000-0000-0000-0001-000000000004','00000000-0000-0000-0000-000000000001','Process maps','Lead to Signed Client','1.0','2026-11-06','A one-page map of how a lead moves through your pipeline until the contract is signed.',4),
 ('00000000-0000-0000-0001-000000000005','00000000-0000-0000-0000-000000000001','Process maps','Project Delivery Flow','1.0','2026-11-06','A one-page map of how work moves from kickoff to handover, including approvals.',5),
 ('00000000-0000-0000-0001-000000000006','00000000-0000-0000-0000-000000000001','System guides','ClickUp Workspace Guide','2.0','2026-11-20','A tour of your workspace: spaces, lists, statuses and the views each team should use.',6),
 ('00000000-0000-0000-0001-000000000007','00000000-0000-0000-0000-000000000001','System guides','Automations Overview (Make)','1.0','2026-11-22','Lists every automation we built, what triggers it and what it does, in plain English.',7),
 ('00000000-0000-0000-0001-000000000008','00000000-0000-0000-0000-000000000001','System guides','Project Handover Summary','1.0','2026-11-28','What we delivered, what is still open and who to contact for support.',8)
on conflict (id) do nothing;

insert into public.lessons (id, company_id, category, title, length, about, related_document_id, sort) values
 ('00000000-0000-0000-0002-000000000001','00000000-0000-0000-0000-000000000001','Getting started','Welcome and portal tour','3 min','A quick walk through this portal: where your documents live, how training works and how to ask the assistant for help.','00000000-0000-0000-0001-000000000008',1),
 ('00000000-0000-0000-0002-000000000002','00000000-0000-0000-0000-000000000001','Getting started','Logging in to your workspace','4 min','How to sign in, set up your profile and find the views your team uses every day.','00000000-0000-0000-0001-000000000006',2),
 ('00000000-0000-0000-0002-000000000003','00000000-0000-0000-0000-000000000001','Getting started','Finding your way around','8 min','A tour of your spaces, lists and statuses, and the views each team should use.','00000000-0000-0000-0001-000000000006',3),
 ('00000000-0000-0000-0002-000000000004','00000000-0000-0000-0000-000000000001','Day-to-day','Creating and assigning tasks','6 min','How to create a task, assign it, set a due date and keep the conversation on the task.','00000000-0000-0000-0001-000000000001',4),
 ('00000000-0000-0000-0002-000000000005','00000000-0000-0000-0000-000000000001','Day-to-day','Moving work through statuses','5 min','What each status means and which automations run when you change one.','00000000-0000-0000-0001-000000000007',5),
 ('00000000-0000-0000-0002-000000000006','00000000-0000-0000-0000-000000000001','Day-to-day','Running the weekly report','7 min','Where the weekly numbers come from and how to send the report.','00000000-0000-0000-0001-000000000002',6),
 ('00000000-0000-0000-0002-000000000007','00000000-0000-0000-0000-000000000001','Day-to-day','What the automations do','9 min','Each Make automation in plain English: what starts it and what it changes.','00000000-0000-0000-0001-000000000007',7)
on conflict (id) do nothing;

-- ---------- New sign-ups get a profile in the demo client ----------
-- To move someone to another client later: Table Editor > profiles > change company_id.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, company_id)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
          new.email,
          '00000000-0000-0000-0000-000000000001')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill anyone who signed up before this script ran
insert into public.profiles (id, full_name, email, company_id)
select u.id, coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email,'@',1)), u.email, '00000000-0000-0000-0000-000000000001'
from auth.users u on conflict (id) do nothing;

-- ---------- Access rules: each client only sees its own material ----------
alter table public.companies       enable row level security;
alter table public.profiles        enable row level security;
alter table public.documents       enable row level security;
alter table public.lessons         enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.chats           enable row level security;
alter table public.chat_messages   enable row level security;

drop policy if exists "own company" on public.companies;
create policy "own company" on public.companies for select to authenticated using (id = public.my_company());

drop policy if exists "see teammates" on public.profiles;
create policy "see teammates" on public.profiles for select to authenticated using (id = auth.uid() or company_id = public.my_company());
drop policy if exists "edit self" on public.profiles;
create policy "edit self" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and company_id is not distinct from public.my_company());

drop policy if exists "company documents" on public.documents;
create policy "company documents" on public.documents for select to authenticated using (company_id = public.my_company());

drop policy if exists "company lessons" on public.lessons;
create policy "company lessons" on public.lessons for select to authenticated using (company_id = public.my_company());

drop policy if exists "team progress" on public.lesson_progress;
create policy "team progress" on public.lesson_progress for select to authenticated using (company_id = public.my_company());
drop policy if exists "own progress insert" on public.lesson_progress;
create policy "own progress insert" on public.lesson_progress for insert to authenticated with check (user_id = auth.uid() and company_id = public.my_company());
drop policy if exists "own progress update" on public.lesson_progress;
create policy "own progress update" on public.lesson_progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and company_id = public.my_company());

drop policy if exists "own chats" on public.chats;
create policy "own chats" on public.chats for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own chat messages" on public.chat_messages;
create policy "own chat messages" on public.chat_messages for all to authenticated
  using (exists (select 1 from public.chats c where c.id = chat_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.chats c where c.id = chat_id and c.user_id = auth.uid()));

grant usage on schema public to authenticated;
grant select on public.companies, public.documents, public.lessons to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.lesson_progress to authenticated;
grant select, insert, update, delete on public.chats, public.chat_messages to authenticated;
grant execute on function public.my_company() to authenticated;
