begin;
alter table public.clothing_items add column if not exists closed_toe boolean;
create table if not exists public.routine_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 settings jsonb not null default '{}'::jsonb
);
alter table public.routine_settings enable row level security;
drop policy if exists own_routine_settings on public.routine_settings;
create policy own_routine_settings on public.routine_settings for all to authenticated
 using (user_id=auth.uid()) with check (user_id=auth.uid());
revoke all on public.routine_settings from anon;
grant select, insert, update on public.routine_settings to authenticated;
create or replace function public.sync_routine_settings(edits jsonb,initial_settings jsonb)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if jsonb_typeof(edits) is distinct from 'object' or jsonb_typeof(initial_settings) is distinct from 'object' then raise exception 'Invalid settings'; end if;
 insert into public.routine_settings(user_id,settings) values(auth.uid(),jsonb_strip_nulls(initial_settings || edits))
 on conflict(user_id) do nothing;
 if edits <> '{}'::jsonb then
 update public.routine_settings set settings=jsonb_strip_nulls(settings || edits) where user_id=auth.uid();
 end if;
 select settings into result from public.routine_settings where user_id=auth.uid();
 return result;
end;
$$;
revoke all on function public.sync_routine_settings(jsonb,jsonb) from public;
grant execute on function public.sync_routine_settings(jsonb,jsonb) to authenticated;
commit;
