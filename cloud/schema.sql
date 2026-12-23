-- One row per record of the app. Each account reaches only its own rows.
create schema if not exists private;
create sequence public.docs_rev;
create table public.docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coll text not null check (coll in ('items','logs','journal','settings')),
  id text not null check (char_length(id) between 1 and 80),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 1500000),
  deleted boolean not null default false,
  changed bigint not null,
  rev bigint not null default 0,
  primary key (user_id, coll, id)
);
create index docs_user_rev on public.docs (user_id, rev);
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update on public.docs to authenticated;
revoke all on sequence public.docs_rev from anon, authenticated, public;
create policy "own rows, read" on public.docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows, add" on public.docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows, change" on public.docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- The newest edit wins. Revisions rise in commit order for one account, so a phone never skips a change.
create function private.docs_write() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 160));
  new.changed := least(new.changed, (extract(epoch from now()) * 1000)::bigint + 60000);
  if tg_op = 'UPDATE' and new.changed < old.changed then return old; end if;
  new.rev := nextval('public.docs_rev');
  return new;
end $$;
revoke all on function private.docs_write() from public, anon, authenticated;
create trigger docs_write before insert or update on public.docs for each row execute function private.docs_write();

-- Lets a signed-in person delete their own account. Their rows go with it.
create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
