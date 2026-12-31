alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('buyer', 'seller', 'admin', 'driver'));

insert into public.profiles (id, full_name, mobile_number)
select
  users.id,
  coalesce(users.raw_user_meta_data ->> 'full_name', ''),
  coalesce(users.raw_user_meta_data ->> 'mobile_number', '')
from auth.users as users
left join public.profiles as profiles on profiles.id = users.id
where profiles.id is null
on conflict (id) do nothing;

alter table public.orders
  add column if not exists payment_method text not null default 'cod',
  add column if not exists shipping_latitude double precision,
  add column if not exists shipping_longitude double precision,
  add column if not exists shipping_location_accuracy double precision,
  add column if not exists assigned_driver_id uuid references public.profiles (id) on delete set null;

alter table public.orders
  drop constraint if exists orders_order_status_check;
alter table public.orders
  add constraint orders_order_status_check check (
    order_status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'cancelled_by_buyer', 'refund_pending', 'refunded')
  );

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_payment_method_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_payment_method_check check (payment_method = 'cod');
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_shipping_coordinates_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_shipping_coordinates_check check (
        (shipping_latitude is null and shipping_longitude is null)
        or (
          shipping_latitude is not null
          and shipping_longitude is not null
          and
          shipping_latitude between -90 and 90
          and shipping_longitude between -180 and 180
        )
      );
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_shipping_location_accuracy_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_shipping_location_accuracy_check check (
        shipping_location_accuracy is null
        or (shipping_location_accuracy >= 0 and shipping_latitude is not null)
      );
  end if;
end;
$$;

create table if not exists public.delivery_tracking (
  order_id uuid primary key references public.orders (id) on delete cascade,
  driver_id uuid not null references public.profiles (id) on delete cascade,
  latitude double precision,
  longitude double precision,
  status text not null default 'assigned'
    check (status in ('assigned', 'in_transit', 'delivered')),
  estimated_delivery_at date,
  started_latitude double precision,
  started_longitude double precision,
  started_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint delivery_tracking_coordinates_check check (
    (latitude is null and longitude is null)
    or (
      latitude is not null
      and longitude is not null
      and
      latitude between -90 and 90
      and longitude between -180 and 180
    )
  )
);

alter table public.delivery_tracking
  add column if not exists started_latitude double precision,
  add column if not exists started_longitude double precision,
  add column if not exists started_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'delivery_tracking_start_coordinates_check'
      and conrelid = 'public.delivery_tracking'::regclass
  ) then
    alter table public.delivery_tracking
      add constraint delivery_tracking_start_coordinates_check check (
        (started_latitude is null and started_longitude is null)
        or (
          started_latitude is not null
          and started_longitude is not null
          and started_latitude between -90 and 90
          and started_longitude between -180 and 180
        )
      );
  end if;
end;
$$;

alter table public.delivery_tracking enable row level security;

drop policy if exists "Buyers read their own orders" on public.orders;
drop policy if exists "Buyers and assigned drivers read orders" on public.orders;
create policy "Buyers and assigned drivers read orders"
  on public.orders for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or assigned_driver_id = (select auth.uid())
    or (select public.is_admin())
  );

drop policy if exists "Order buyers and drivers read delivery tracking" on public.delivery_tracking;
create policy "Order buyers and drivers read delivery tracking"
  on public.delivery_tracking for select to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = delivery_tracking.order_id
        and (
          orders.buyer_id = (select auth.uid())
          or orders.assigned_driver_id = (select auth.uid())
          or (select public.is_admin())
        )
    )
  );

revoke all on public.delivery_tracking from anon, authenticated;
grant select on public.delivery_tracking to authenticated;

drop function if exists public.create_marketplace_order_requests_with_location(
  jsonb, text, text, text, text, text, text, double precision, double precision
);

create or replace function public.create_marketplace_order_requests_with_location(
  p_items jsonb,
  p_shipping_name text,
  p_shipping_phone text,
  p_shipping_address text,
  p_shipping_district text,
  p_shipping_city text,
  p_shipping_postal_code text,
  p_shipping_latitude double precision,
  p_shipping_longitude double precision,
  p_shipping_location_accuracy double precision
)
returns setof uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_order_id uuid;
begin
  if (p_shipping_latitude is null) <> (p_shipping_longitude is null) then
    raise exception 'Both location coordinates must be provided together.';
  end if;
  if p_shipping_latitude is not null
    and (p_shipping_latitude not between -90 and 90 or p_shipping_longitude not between -180 and 180) then
    raise exception 'The delivery location is invalid.';
  end if;
  if p_shipping_location_accuracy is not null
    and (p_shipping_latitude is null or p_shipping_location_accuracy < 0) then
    raise exception 'The delivery location accuracy is invalid.';
  end if;

  for new_order_id in
    select * from public.create_marketplace_order_requests(
      p_items,
      p_shipping_name,
      p_shipping_phone,
      p_shipping_address,
      p_shipping_district,
      p_shipping_city,
      p_shipping_postal_code
    )
  loop
    update public.orders
    set shipping_latitude = p_shipping_latitude,
        shipping_longitude = p_shipping_longitude,
        shipping_location_accuracy = p_shipping_location_accuracy,
        payment_method = 'cod'
    where id = new_order_id
      and buyer_id = (select auth.uid());
    if not found then
      raise exception 'Could not save the delivery location for this order.';
    end if;
    return next new_order_id;
  end loop;
  return;
end;
$$;

revoke all on function public.create_marketplace_order_requests_with_location(jsonb, text, text, text, text, text, text, double precision, double precision, double precision) from public;
grant execute on function public.create_marketplace_order_requests_with_location(jsonb, text, text, text, text, text, text, double precision, double precision, double precision) to authenticated;

drop function if exists public.assign_delivery_driver(uuid, text, date);

create function public.assign_delivery_driver(
  p_order_id uuid,
  p_driver_phone text,
  p_estimated_delivery_at date
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  selected_driver_id uuid;
  current_status text;
  input_phone_digits text;
  matching_driver_count bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to assign a driver.';
  end if;
  if p_estimated_delivery_at is not null and p_estimated_delivery_at < current_date then
    raise exception 'The estimated delivery date cannot be in the past.';
  end if;

  select order_status into current_status
  from public.orders
  where id = p_order_id
    and seller_id = (select auth.uid());
  if current_status is null then
    raise exception 'This order is not available to your account.';
  end if;
  if current_status not in ('confirmed', 'processing') then
    raise exception 'Accept the order before assigning a driver.';
  end if;

  input_phone_digits := regexp_replace(coalesce(p_driver_phone, ''), '[^0-9]', '', 'g');
  if length(input_phone_digits) < 10 then
    raise exception 'Enter a valid driver mobile number with at least 10 digits.';
  end if;

  select count(*), (array_agg(driver_profiles.id))[1]
  into matching_driver_count, selected_driver_id
  from (
    select
      id,
      role,
      regexp_replace(coalesce(mobile_number, ''), '[^0-9]', '', 'g') as phone_digits
    from public.profiles
  ) as driver_profiles
  where driver_profiles.role = 'driver'
    and length(driver_profiles.phone_digits) >= 10
    and right(driver_profiles.phone_digits, 10) = right(input_phone_digits, 10);
  if matching_driver_count = 0 then
    raise exception 'No driver account was found for this mobile number. The driver account must have this number saved and role set to driver.';
  elsif matching_driver_count > 1 then
    raise exception 'More than one driver account uses this mobile number. Use a unique number for each driver.';
  end if;

  update public.orders
  set assigned_driver_id = selected_driver_id
  where id = p_order_id;

  insert into public.delivery_tracking (
    order_id, driver_id, status, estimated_delivery_at, updated_at
  )
  values (
    p_order_id, selected_driver_id, 'assigned', p_estimated_delivery_at, now()
  )
  on conflict (order_id) do update
    set driver_id = excluded.driver_id,
        latitude = null,
        longitude = null,
        started_latitude = null,
        started_longitude = null,
        started_at = null,
        status = 'assigned',
        estimated_delivery_at = excluded.estimated_delivery_at,
        updated_at = now();
end;
$$;

revoke all on function public.assign_delivery_driver(uuid, text, date) from public;
grant execute on function public.assign_delivery_driver(uuid, text, date) to authenticated;

create or replace function public.update_driver_location(
  p_order_id uuid,
  p_latitude double precision,
  p_longitude double precision
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to share a delivery location.';
  end if;
  if p_latitude is null or p_longitude is null
    or p_latitude not between -90 and 90
    or p_longitude not between -180 and 180 then
    raise exception 'The delivery location is invalid.';
  end if;

  update public.delivery_tracking
  set latitude = p_latitude,
      longitude = p_longitude,
      started_latitude = coalesce(started_latitude, p_latitude),
      started_longitude = coalesce(started_longitude, p_longitude),
      started_at = coalesce(started_at, now()),
      status = 'in_transit',
      updated_at = now()
  where order_id = p_order_id
    and driver_id = (select auth.uid())
    and status <> 'delivered';
  if not found then
    raise exception 'This delivery is not assigned to your account or is already complete.';
  end if;

  update public.orders
  set order_status = 'shipped'
  where id = p_order_id
    and assigned_driver_id = (select auth.uid())
    and order_status in ('confirmed', 'processing', 'shipped');
  if not found then
    raise exception 'This order is not ready for delivery tracking.';
  end if;
end;
$$;

revoke all on function public.update_driver_location(uuid, double precision, double precision) from public;
grant execute on function public.update_driver_location(uuid, double precision, double precision) to authenticated;

create or replace function public.complete_driver_delivery(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to complete a delivery.';
  end if;

  update public.delivery_tracking
  set latitude = null,
      longitude = null,
      status = 'delivered',
      updated_at = now()
  where order_id = p_order_id
    and driver_id = (select auth.uid())
    and status = 'in_transit';
  if not found then
    raise exception 'Start location sharing before completing this delivery.';
  end if;

  update public.orders
  set order_status = 'delivered'
  where id = p_order_id
    and assigned_driver_id = (select auth.uid())
    and order_status = 'shipped';
  if not found then
    raise exception 'This order is not in transit.';
  end if;
end;
$$;

revoke all on function public.complete_driver_delivery(uuid) from public;
grant execute on function public.complete_driver_delivery(uuid) to authenticated;

create or replace function public.cancel_buyer_order_request(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to cancel an order.';
  end if;

  update public.orders
  set order_status = 'cancelled_by_buyer',
      assigned_driver_id = null
  where id = p_order_id
    and buyer_id = (select auth.uid())
    and order_status in ('pending', 'confirmed', 'processing');
  if not found then
    raise exception 'Only your not-yet-dispatched orders can be cancelled.';
  end if;

  delete from public.delivery_tracking
  where order_id = p_order_id;
end;
$$;

revoke all on function public.cancel_buyer_order_request(uuid) from public;
grant execute on function public.cancel_buyer_order_request(uuid) to authenticated;

create or replace function public.delete_buyer_order_request(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to delete an order.';
  end if;

  delete from public.orders
  where id = p_order_id
    and buyer_id = (select auth.uid())
    and order_status in ('pending', 'cancelled', 'cancelled_by_buyer', 'completed');
  if not found then
    raise exception 'Only your pending, cancelled, or completed orders can be deleted.';
  end if;
end;
$$;

revoke all on function public.delete_buyer_order_request(uuid) from public;
grant execute on function public.delete_buyer_order_request(uuid) to authenticated;

create or replace function public.complete_buyer_order_request(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to complete an order.';
  end if;

  update public.orders
  set order_status = 'completed'
  where id = p_order_id
    and buyer_id = (select auth.uid())
    and order_status = 'delivered';
  if not found then
    raise exception 'Only your delivered orders can be marked complete.';
  end if;
end;
$$;

revoke all on function public.complete_buyer_order_request(uuid) from public;
grant execute on function public.complete_buyer_order_request(uuid) to authenticated;

drop view if exists public.seller_order_requests;
create view public.seller_order_requests
with (security_barrier = true)
as
  select
    orders.id,
    orders.seller_id,
    orders.total_amount,
    orders.order_status,
    orders.created_at,
    orders.shipping_name,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_phone end as shipping_phone,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_address end as shipping_address,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_district end as shipping_district,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_city end as shipping_city,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_postal_code end as shipping_postal_code,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_latitude end as shipping_latitude,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_longitude end as shipping_longitude,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_location_accuracy end as shipping_location_accuracy,
    orders.assigned_driver_id,
    driver_profiles.full_name as driver_name,
    delivery_tracking.status as delivery_status,
    delivery_tracking.estimated_delivery_at,
    delivery_tracking.latitude as driver_latitude,
    delivery_tracking.longitude as driver_longitude,
    delivery_tracking.updated_at as tracking_updated_at
  from public.orders
  left join public.delivery_tracking on delivery_tracking.order_id = orders.id
  left join public.profiles as driver_profiles on driver_profiles.id = orders.assigned_driver_id
  where orders.seller_id = (select auth.uid());

grant select on public.seller_order_requests to authenticated;

-- Promote a driver's already-registered account in the SQL Editor:
-- update public.profiles
-- set role = 'driver'
-- where id = (select id from auth.users where lower(email) = lower('driver@example.com'));

notify pgrst, 'reload schema';
