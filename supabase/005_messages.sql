-- ============================================================
-- Update 5: "Chat to Penguin" messages between clients and the Penguin team
-- Paste into Supabase > SQL Editor and click Run. Safe to run more than once.
-- ============================================================

-- One conversation = one topic (like an email thread), shared with the client's whole team.
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.my_company() references public.companies(id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  recipient text not null default 'implementer' check (recipient in ('implementer','team')),
  subject text not null,
  status text not null default 'open' check (status in ('open','resolved')),
  related_lesson_id uuid references public.lessons(id) on delete set null,
  related_document_id uuid references public.documents(id) on delete set null,
  source_chat_id uuid references public.chats(id) on delete set null,   -- Penguin Assistant chat it was handed off from
  last_message_at timestamptz not null default now(),
  last_sender_role text,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  company_id uuid references public.companies(id) on delete cascade,
  sender_id uuid default auth.uid() references public.profiles(id) on delete set null,
  sender_name text,
  sender_role text not null default 'client' check (sender_role in ('client','team','assistant')),
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index if not exists conversation_messages_conv on public.conversation_messages (conversation_id, id);
create index if not exists conversations_company on public.conversations (company_id, last_message_at desc);

-- When each person last opened each conversation (for unread dots)
create table if not exists public.conversation_reads (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);

-- ---------- Fill in sender details automatically ----------
-- People signed in to the portal can't pretend to be the Penguin team:
-- admins are always 'team', everyone else 'client'. The agent (service key, no signed-in user)
-- can post as 'assistant'.
create or replace function public.prepare_conversation_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select company_id into new.company_id from public.conversations where id = new.conversation_id;
  if auth.uid() is not null then
    new.sender_id := auth.uid();
    new.sender_role := case when public.is_admin() then 'team' else 'client' end;
    select coalesce(full_name, email) into new.sender_name from public.profiles where id = auth.uid();
  else
    new.sender_name := coalesce(new.sender_name, case when new.sender_role = 'assistant' then 'Penguin Assistant' else 'The Penguin Group' end);
  end if;
  return new;
end $$;
drop trigger if exists conversation_message_prepare on public.conversation_messages;
create trigger conversation_message_prepare before insert on public.conversation_messages
  for each row execute function public.prepare_conversation_message();

-- New message bumps the conversation to the top, and a client reply re-opens it
create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
     set last_message_at = new.created_at,
         last_sender_role = new.sender_role,
         status = case when new.sender_role = 'client' then 'open' else status end
   where id = new.conversation_id;
  return new;
end $$;
drop trigger if exists conversation_message_touch on public.conversation_messages;
create trigger conversation_message_touch after insert on public.conversation_messages
  for each row execute function public.touch_conversation();

-- ---------- Access rules ----------
alter table public.conversations         enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.conversation_reads    enable row level security;

drop policy if exists "conversations read" on public.conversations;
create policy "conversations read" on public.conversations for select to authenticated
  using (company_id = public.my_company() or public.is_admin());
drop policy if exists "conversations insert" on public.conversations;
create policy "conversations insert" on public.conversations for insert to authenticated
  with check (created_by = auth.uid() and (company_id = public.my_company() or public.is_admin()));
drop policy if exists "conversations update" on public.conversations;
create policy "conversations update" on public.conversations for update to authenticated
  using (company_id = public.my_company() or public.is_admin())
  with check (company_id = public.my_company() or public.is_admin());

drop policy if exists "messages read" on public.conversation_messages;
create policy "messages read" on public.conversation_messages for select to authenticated
  using (company_id = public.my_company() or public.is_admin());
drop policy if exists "messages insert" on public.conversation_messages;
create policy "messages insert" on public.conversation_messages for insert to authenticated
  with check (exists (select 1 from public.conversations c where c.id = conversation_id
                      and (c.company_id = public.my_company() or public.is_admin())));

drop policy if exists "own reads" on public.conversation_reads;
create policy "own reads" on public.conversation_reads for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update on public.conversations to authenticated;
grant select, insert on public.conversation_messages to authenticated;
grant select, insert, update on public.conversation_reads to authenticated;

-- Admins need to see client names on conversations from every organisation (already allowed by
-- "admin profiles read"). Clients see their teammates' names through "see teammates".

-- ---------- Live updates (new messages appear without refreshing) ----------
do $$ begin
  alter publication supabase_realtime add table public.conversation_messages;
exception when duplicate_object or undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.conversations;
exception when duplicate_object or undefined_object then null; end $$;
