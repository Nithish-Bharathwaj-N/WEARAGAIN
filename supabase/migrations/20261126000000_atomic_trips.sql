create function public.create_trip_with_packing(trip_data jsonb, garment_ids uuid[])
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  account uuid := auth.uid();
  new_id uuid;
  packed jsonb;
begin
  if account is null then raise exception 'Sign in to create a trip'; end if;
  if exists (select 1 from unnest(garment_ids) g where not exists
    (select 1 from public.clothing_items c where c.id = g and c.user_id = account))
    then raise exception 'Unknown garment'; end if;
  insert into public.trips(user_id,name,destination,start_date,end_date,trip_type,activities,notes)
    values(account,trip_data->>'name',trip_data->>'destination',(trip_data->>'start_date')::date,
      (trip_data->>'end_date')::date,coalesce(trip_data->>'trip_type','vacation'),
      array(select jsonb_array_elements_text(coalesce(nullif(trip_data->'activities','null'::jsonb),'[]'))),trip_data->>'notes')
    returning id into new_id;
  with added as (
    insert into public.packing_items(trip_id,user_id,clothing_item_id,category)
      select distinct new_id,account,g,'capsule' from unnest(garment_ids) g returning *
  ) select coalesce(jsonb_agg(to_jsonb(added)), '[]') into packed from added;
  return jsonb_build_object('trip_id', new_id, 'packing_items', packed);
end;
$$;
revoke all on function public.create_trip_with_packing(jsonb,uuid[]) from public;
grant execute on function public.create_trip_with_packing(jsonb,uuid[]) to authenticated;
