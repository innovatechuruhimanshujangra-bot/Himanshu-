alter table public.profiles
  drop constraint if exists profiles_role_check;

update public.profiles
set role = 'seller'
where role = 'driver';

alter table public.profiles
  add constraint profiles_role_check check (role in ('buyer', 'seller', 'admin'));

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
  add column if not exists shipping_location_accuracy double precision;

alter table public.orders
  drop column if exists assigned_driver_id;

alter table public.orders
  add column if not exists delivery_stage text not null default 'not_started',
  add column if not exists estimated_delivery_at timestamptz;

update public.orders
set delivery_stage = case order_status
  when 'confirmed' then 'accepted'
  when 'processing' then 'accepted'
  when 'shipped' then 'on_the_way'
  when 'delivered' then 'arrived'
  when 'completed' then 'completed'
  else 'not_started'
end
where delivery_stage = 'not_started';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_delivery_stage_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_delivery_stage_check
      check (delivery_stage in ('not_started', 'accepted', 'on_the_way', 'halfway', 'arrived', 'completed'));
  end if;
end;
$$;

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
drop policy if exists "Buyers and assigned sellers read orders" on public.orders;
drop policy if exists "Buyers and sellers read orders" on public.orders;
create policy "Buyers and sellers read orders"
  on public.orders for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or seller_id = (select auth.uid())
    or (select public.is_admin())
  );

drop policy if exists "Order buyers and drivers read delivery tracking" on public.delivery_tracking;
drop policy if exists "Order buyers and sellers read delivery tracking" on public.delivery_tracking;
create policy "Order buyers and sellers read delivery tracking"
  on public.delivery_tracking for select to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = delivery_tracking.order_id
        and (
          orders.buyer_id = (select auth.uid())
          or orders.seller_id = (select auth.uid())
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
drop function if exists public.update_driver_location(uuid, double precision, double precision);
drop function if exists public.complete_driver_delivery(uuid);
drop function if exists public.start_seller_delivery(uuid, date);
drop function if exists public.update_seller_location(uuid, double precision, double precision);

create or replace function public.respond_to_seller_order(p_order_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to respond to an order.';
  end if;
  if p_accept is null then
    raise exception 'Choose whether to accept or decline this order.';
  end if;

  update public.orders
  set order_status = case when p_accept then 'confirmed' else 'cancelled' end,
      delivery_stage = case when p_accept then 'accepted' else 'not_started' end
  where id = p_order_id
    and seller_id = (select auth.uid())
    and order_status = 'pending';

  if not found then
    raise exception 'This order request is unavailable or has already been processed.';
  end if;
end;
$$;

revoke all on function public.respond_to_seller_order(uuid, boolean) from public;
grant execute on function public.respond_to_seller_order(uuid, boolean) to authenticated;

create or replace function public.start_seller_delivery(
  p_order_id uuid,
  p_estimated_delivery_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to start a delivery.';
  end if;
  if p_estimated_delivery_at is null or p_estimated_delivery_at <= now() then
    raise exception 'Choose an estimated delivery time in the future.';
  end if;

  update public.orders
  set order_status = 'shipped',
      delivery_stage = 'on_the_way',
      estimated_delivery_at = p_estimated_delivery_at
  where id = p_order_id
    and seller_id = (select auth.uid())
    and order_status = 'confirmed'
    and delivery_stage = 'accepted';
  if not found then
    raise exception 'Accept the order before starting delivery.';
  end if;
end;
$$;

revoke all on function public.start_seller_delivery(uuid, timestamptz) from public;
grant execute on function public.start_seller_delivery(uuid, timestamptz) to authenticated;

create or replace function public.mark_seller_delivery_halfway(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to update delivery progress.';
  end if;

  update public.orders
  set delivery_stage = 'halfway'
  where id = p_order_id
    and seller_id = (select auth.uid())
    and order_status = 'shipped'
    and delivery_stage = 'on_the_way';
  if not found then
    raise exception 'Start the delivery before marking it halfway.';
  end if;
end;
$$;

revoke all on function public.mark_seller_delivery_halfway(uuid) from public;
grant execute on function public.mark_seller_delivery_halfway(uuid) to authenticated;

create or replace function public.complete_seller_delivery(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to complete a delivery.';
  end if;

  update public.orders
  set order_status = 'delivered',
      delivery_stage = 'arrived'
  where id = p_order_id
    and seller_id = (select auth.uid())
    and order_status = 'shipped'
    and delivery_stage in ('on_the_way', 'halfway');
  if not found then
    raise exception 'Start the delivery before marking it as arrived.';
  end if;

  update public.delivery_tracking
  set latitude = null,
      longitude = null,
      status = 'delivered',
      updated_at = now()
  where order_id = p_order_id;
end;
$$;

revoke all on function public.complete_seller_delivery(uuid) from public;
grant execute on function public.complete_seller_delivery(uuid) to authenticated;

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
      delivery_stage = 'not_started',
      estimated_delivery_at = null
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
  set order_status = 'completed',
      delivery_stage = 'completed'
  where id = p_order_id
    and buyer_id = (select auth.uid())
    and order_status = 'delivered'
    and delivery_stage = 'arrived';
  if not found then
    raise exception 'Confirm that the order arrived before marking it complete.';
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
    orders.delivery_stage,
    orders.estimated_delivery_at,
    orders.created_at,
    orders.shipping_name,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_phone end as shipping_phone,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_address end as shipping_address,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_district end as shipping_district,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_city end as shipping_city,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_postal_code end as shipping_postal_code,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_latitude end as shipping_latitude,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_longitude end as shipping_longitude,
    case when orders.order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then orders.shipping_location_accuracy end as shipping_location_accuracy
  from public.orders
  where orders.seller_id = (select auth.uid());

grant select on public.seller_order_requests to authenticated;

create or replace view public.buyer_order_items
with (security_barrier = true)
as
  select
    order_items.order_id,
    order_items.product_name,
    order_items.quantity,
    order_items.unit_price,
    products.preview_url
  from public.order_items
  join public.orders on orders.id = order_items.order_id
  join public.products on products.id = order_items.product_id
  where orders.buyer_id = (select auth.uid())
    or (select public.is_admin());

revoke all on public.buyer_order_items from public, anon, authenticated;
grant select on public.buyer_order_items to authenticated;

notify pgrst, 'reload schema';
