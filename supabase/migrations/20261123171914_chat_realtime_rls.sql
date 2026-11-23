create or replace function public.xoudplay_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new."updatedAt" = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['users', 'profiles', 'listings', 'posts', 'conversations', 'membershipPlans', 'subscriptions'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.xoudplay_set_updated_at()', table_name || '_set_updated_at', table_name);
  end loop;
end;
$$;

-- All app data is accessed through the authenticated server-side PostgreSQL
-- connection. Direct Data API access is closed unless a table has an explicit policy.
alter table public."users" enable row level security;
alter table public."profiles" enable row level security;
alter table public."listings" enable row level security;
alter table public."listingImages" enable row level security;
alter table public."favorites" enable row level security;
alter table public."posts" enable row level security;
alter table public."postLikes" enable row level security;
alter table public."comments" enable row level security;
alter table public."follows" enable row level security;
alter table public."conversations" enable row level security;
alter table public."messages" enable row level security;
alter table public."notifications" enable row level security;
alter table public."xpEvents" enable row level security;
alter table public."membershipPlans" enable row level security;
alter table public."subscriptions" enable row level security;
alter table public."paymentEvents" enable row level security;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.can_read_xoudplay_conversation(p_conversation_id integer)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public."conversations" c
    join public."users" u
      on u.id = c."buyerId" or u.id = c."sellerId"
    where c.id = p_conversation_id
      and u."authUserId" = auth.uid()
  );
$$;

revoke all on function private.can_read_xoudplay_conversation(integer) from public;
grant execute on function private.can_read_xoudplay_conversation(integer) to authenticated;

grant select on table public."messages" to authenticated;

drop policy if exists "Conversation participants can read messages" on public."messages";
create policy "Conversation participants can read messages"
  on public."messages"
  for select
  to authenticated
  using (private.can_read_xoudplay_conversation("conversationId"));

do $$
begin
  alter publication supabase_realtime add table public."messages";
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;
