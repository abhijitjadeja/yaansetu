alter table public.inventory
  add column if not exists is_electric boolean not null default false,
  add column if not exists ev_range_miles integer,
  add column if not exists battery_capacity_kwh numeric,
  add column if not exists battery_health_percent integer;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'inventory_ev_range_miles_nonnegative'
      and conrelid = 'public.inventory'::regclass
  ) then
    alter table public.inventory
      add constraint inventory_ev_range_miles_nonnegative
      check (ev_range_miles is null or ev_range_miles >= 0);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'inventory_battery_capacity_kwh_nonnegative'
      and conrelid = 'public.inventory'::regclass
  ) then
    alter table public.inventory
      add constraint inventory_battery_capacity_kwh_nonnegative
      check (battery_capacity_kwh is null or battery_capacity_kwh >= 0);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'inventory_battery_health_percent_valid'
      and conrelid = 'public.inventory'::regclass
  ) then
    alter table public.inventory
      add constraint inventory_battery_health_percent_valid
      check (battery_health_percent is null or battery_health_percent between 1 and 100);
  end if;
end $$;
