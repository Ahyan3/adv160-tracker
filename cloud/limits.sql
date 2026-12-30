-- Limits per account, for when anyone can sign up. One person cannot fill the free space of everybody else.
-- 10,000 records and 500 files are years of use for one rider. What is already saved stays, and edits still work at the limit.
create function private.docs_room() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.docs where user_id = new.user_id and coll = new.coll and id = new.id)
    and (select count(*) from public.docs where user_id = new.user_id) >= 10000 then
    raise exception 'This account is full.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function private.docs_room() from public, anon, authenticated;
create trigger docs_room before insert on public.docs for each row execute function private.docs_room();
-- Says only whether the signed-in person has room left. A policy cannot count its own table, so a function does.
create function private.files_room() returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 500 from storage.objects where bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text
$$;
revoke all on function private.files_room() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.files_room() to authenticated;
create policy "own files, limit" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'files' or (select private.files_room()));
