create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  mobile_number text not null default '',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, mobile_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'mobile_number', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

insert into public.profiles (id, full_name, mobile_number)
select
  users.id,
  coalesce(users.raw_user_meta_data ->> 'full_name', ''),
  coalesce(users.raw_user_meta_data ->> 'mobile_number', '')
from auth.users as users
left join public.profiles as profiles on profiles.id = users.id
where profiles.id is null
on conflict (id) do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('artworks', 'notes', 'projects')),
  name text not null check (char_length(name) between 2 and 120),
  description text not null check (char_length(description) between 10 and 5000),
  item_type text not null check (item_type in ('physical', 'digital')),
  price numeric(10, 2) not null check (price > 0),
  preview_url text,
  private_file_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  constraint digital_file_required check (
    item_type <> 'digital' or private_file_path is not null or status <> 'approved'
  )
);

alter table public.products
  add column if not exists item_type text,
  add column if not exists preview_url text,
  add column if not exists private_file_path text,
  add column if not exists status text,
  add column if not exists created_at timestamptz;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'products'
      and column_name = 'image_url'
  ) then
    execute 'update public.products set preview_url = image_url where preview_url is null and image_url is not null';
  end if;
end;
$$;

update public.products
set item_type = coalesce(item_type, 'physical'),
    status = coalesce(status, 'pending'),
    created_at = coalesce(created_at, now());

update public.products
set status = 'approved'
where status = 'pending'
  and preview_url is not null
  and (item_type <> 'digital' or private_file_path is not null);

alter table public.products
  alter column item_type set default 'physical',
  alter column item_type set not null,
  alter column status set default 'pending',
  alter column status set not null,
  alter column created_at set default now(),
  alter column created_at set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_item_type_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_item_type_check check (item_type in ('physical', 'digital'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_status_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_status_check check (status in ('pending', 'approved', 'rejected'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'digital_file_required'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint digital_file_required check (
        item_type <> 'digital' or private_file_path is not null or status <> 'approved'
      );
  end if;
end;
$$;

create index if not exists products_public_listing_idx
  on public.products (category, created_at desc)
  where status = 'approved';
create index if not exists products_seller_idx on public.products (seller_id, created_at desc);

drop view if exists public.public_products;
create view public.public_products
with (security_barrier = true)
as
  select id, category, name, description, item_type, price, preview_url, created_at
  from public.products
  where status = 'approved';

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  seller_id uuid references public.profiles (id) on delete set null,
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refund_pending', 'refunded')),
  order_status text not null default 'pending'
    check (order_status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'cancelled_by_buyer', 'refund_pending', 'refunded')),
  shipping_name text,
  shipping_phone text,
  shipping_address text,
  shipping_district text,
  shipping_city text,
  shipping_postal_code text,
  payment_reference text unique,
  created_at timestamptz not null default now()
);

alter table public.orders
  add column if not exists seller_id uuid references public.profiles (id) on delete set null;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price > 0)
);

create index if not exists orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index if not exists orders_seller_idx on public.orders (seller_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, mobile_number, preferred_language) on public.profiles to authenticated;

drop policy if exists "Users read their own profile" on public.profiles;
create policy "Users read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "Approved products and owners are visible" on public.products;
drop policy if exists "Sellers read their own listings" on public.products;
create policy "Sellers read their own listings"
  on public.products for select to anon, authenticated
  using (seller_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Sellers create pending listings" on public.products;
create policy "Sellers create pending listings"
  on public.products for insert to authenticated
  with check (seller_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Sellers update pending listings" on public.products;
create policy "Sellers update pending listings"
  on public.products for update to authenticated
  using (seller_id = (select auth.uid()) and status = 'pending')
  with check (
    seller_id = (select auth.uid())
    and status in ('pending', 'approved')
    and (
      status = 'pending'
      or (
        preview_url is not null
        and (item_type <> 'digital' or private_file_path is not null)
      )
    )
  );

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Sellers delete their own products" on public.products;
create policy "Sellers delete their own products"
  on public.products for delete to authenticated
  using (seller_id = (select auth.uid()));

grant select on public.public_products to anon, authenticated;
grant select, insert, update, delete on public.products to authenticated;

drop policy if exists "Buyers read their own orders" on public.orders;
create policy "Buyers read their own orders"
  on public.orders for select to authenticated
  using (buyer_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Buyers read their purchased order items" on public.order_items;
create policy "Buyers read their purchased order items"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and (orders.buyer_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

grant select on public.orders, public.order_items to authenticated;

create or replace view public.seller_order_requests
with (security_barrier = true)
as
  select
    id,
    seller_id,
    total_amount,
    order_status,
    created_at,
    shipping_name,
    case when order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then shipping_phone end as shipping_phone,
    case when order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then shipping_address end as shipping_address,
    case when order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then shipping_district end as shipping_district,
    case when order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then shipping_city end as shipping_city,
    case when order_status in ('confirmed', 'processing', 'shipped', 'delivered', 'completed') then shipping_postal_code end as shipping_postal_code
  from public.orders
  where seller_id = (select auth.uid());

create or replace view public.seller_order_items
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
  where orders.seller_id = (select auth.uid());

grant select on public.seller_order_requests, public.seller_order_items to authenticated;

create or replace function public.create_marketplace_order_requests(
  p_items jsonb,
  p_shipping_name text,
  p_shipping_phone text,
  p_shipping_address text,
  p_shipping_district text,
  p_shipping_city text,
  p_shipping_postal_code text
)
returns setof uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  buyer uuid := (select auth.uid());
  seller_group record;
  new_order_id uuid;
  item_count integer;
  available_count integer;
begin
  if buyer is null then
    raise exception 'Sign in is required to place an order.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'The cart is empty.';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'The cart is empty.';
  end if;
  if nullif(btrim(p_shipping_name), '') is null
    or nullif(btrim(p_shipping_phone), '') is null
    or nullif(btrim(p_shipping_address), '') is null
    or nullif(btrim(p_shipping_district), '') is null
    or nullif(btrim(p_shipping_city), '') is null
    or nullif(btrim(p_shipping_postal_code), '') is null then
    raise exception 'Complete all delivery details.';
  end if;

  select count(*) into item_count
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer);
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    where item.product_id is null or item.quantity is null or item.quantity < 1 or item.quantity > 99
  ) then
    raise exception 'The cart contains an invalid quantity.';
  end if;

  select count(*) into available_count
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
  join public.products on products.id = item.product_id
  where products.status = 'approved';

  if item_count = 0 or item_count <> available_count then
    raise exception 'One or more products are no longer available.';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    join public.products on products.id = item.product_id
    where products.seller_id = buyer
  ) then
    raise exception 'You cannot place an order for your own listing.';
  end if;

  for seller_group in
    select products.seller_id, sum(products.price * item.quantity)::numeric(10, 2) as amount
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    join public.products on products.id = item.product_id
    where products.status = 'approved'
    group by products.seller_id
  loop
    insert into public.orders (
      buyer_id, seller_id, total_amount, payment_status, order_status,
      shipping_name, shipping_phone, shipping_address, shipping_district,
      shipping_city, shipping_postal_code
    )
    values (
      buyer, seller_group.seller_id, seller_group.amount, 'pending', 'pending',
      btrim(p_shipping_name), btrim(p_shipping_phone), btrim(p_shipping_address),
      btrim(p_shipping_district), btrim(p_shipping_city), btrim(p_shipping_postal_code)
    )
    returning id into new_order_id;

    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price)
    select new_order_id, products.id, products.name, sum(item.quantity), products.price
    from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer)
    join public.products on products.id = item.product_id
    where products.seller_id = seller_group.seller_id
      and products.status = 'approved'
    group by products.id, products.name, products.price;

    return next new_order_id;
  end loop;
  return;
end;
$$;

revoke all on function public.create_marketplace_order_requests(jsonb, text, text, text, text, text, text) from public;
grant execute on function public.create_marketplace_order_requests(jsonb, text, text, text, text, text, text) to authenticated;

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

  update public.orders
  set order_status = case when p_accept then 'confirmed' else 'cancelled' end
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

insert into storage.buckets (id, name, public)
values ('product-files', 'product-files', false)
on conflict (id) do update set public = false;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-previews', 'product-previews', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Sellers upload previews for their own listings" on storage.objects;
create policy "Sellers upload previews for their own listings"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-previews'
    and exists (
      select 1 from public.products
      where products.id::text = (storage.foldername(storage.objects.name))[1]
        and products.seller_id = (select auth.uid())
        and products.status = 'pending'
    )
  );

drop policy if exists "Sellers upload files for their own listings" on storage.objects;
create policy "Sellers upload files for their own listings"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-files'
    and exists (
      select 1 from public.products
      where products.id::text = (storage.foldername(storage.objects.name))[1]
        and products.seller_id = (select auth.uid())
        and products.status = 'pending'
    )
  );

drop policy if exists "Buyers download files for paid purchases" on storage.objects;
create policy "Buyers download files for paid purchases"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'product-files'
    and exists (
      select 1
      from public.order_items
      join public.orders on orders.id = order_items.order_id
      where order_items.product_id::text = (storage.foldername(storage.objects.name))[1]
        and orders.buyer_id = (select auth.uid())
        and orders.payment_status = 'paid'
    )
  );

notify pgrst, 'reload schema';
