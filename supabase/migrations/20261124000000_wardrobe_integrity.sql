-- Only privileged processes may assign tiers or quotas.
revoke insert, update, delete on public.feature_entitlements from anon, authenticated;

create or replace function public.wear_planned_outfit(plan_id uuid, wear_date date)
returns void language plpgsql security invoker set search_path = public as $$
declare chosen public.outfit_plans;
begin
  update public.outfit_plans set is_worn = true
    where id = plan_id and user_id = auth.uid() and not is_worn returning * into chosen;
  if not found then return; end if;
  insert into public.wear_logs(user_id, clothing_item_id, outfit_name, occasion, worn_at)
    select auth.uid(), item.id, chosen.outfit_name, chosen.occasion, wear_date
    from public.clothing_items item where item.user_id = auth.uid() and item.id = any(chosen.item_ids);
end;
$$;
revoke all on function public.wear_planned_outfit(uuid,date) from public;
grant execute on function public.wear_planned_outfit(uuid,date) to authenticated;

insert into storage.buckets(id,name,public)
values ('wardrobe-images','wardrobe-images',false) on conflict(id) do nothing;
create policy "Mobile wardrobe owner access" on storage.objects for all to authenticated
using (bucket_id = 'wardrobe-images' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'wardrobe-images' and (storage.foldername(name))[1] = auth.uid()::text);

create function public.clean_removed_garment() returns trigger
language plpgsql set search_path = public as $$
begin
  update public.outfits set item_ids=array_remove(item_ids,old.id::text)
    where user_id=old.user_id and old.id::text=any(item_ids);
  update public.outfit_plans set item_ids=array_remove(item_ids,old.id)
    where user_id=old.user_id and old.id=any(item_ids);
  return old;
end;
$$;
create trigger remove_garment_references after delete on public.clothing_items
for each row execute function public.clean_removed_garment();

create table if not exists public.outfit_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  outfit_id text not null,
  rating integer not null check (rating between 1 and 5),
  occasion text, feedback text[], item_ids text[], rated_at date not null,
  unique(user_id,outfit_id)
);
alter table public.outfit_ratings enable row level security;
create policy "Account outfit ratings" on public.outfit_ratings for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
