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

create index if not exists products_public_listing_idx
  on public.products (category, created_at desc)
  where status = 'approved';
create index if not exists products_seller_idx on public.products (seller_id, created_at desc);

create or replace view public.public_products
with (security_barrier = true)
as
  select id, category, name, description, item_type, price, preview_url, created_at
  from public.products
  where status = 'approved';

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refund_pending', 'refunded')),
  order_status text not null default 'pending'
    check (order_status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refund_pending', 'refunded')),
  shipping_name text,
  shipping_phone text,
  shipping_address text,
  shipping_district text,
  shipping_city text,
  shipping_postal_code text,
  payment_reference text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price > 0)
);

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
  with check (seller_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.public_products to anon, authenticated;
grant select, insert, update on public.products to authenticated;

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
      where products.id::text = (storage.foldername(name))[1]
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
      where products.id::text = (storage.foldername(name))[1]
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
      where order_items.product_id::text = (storage.foldername(name))[1]
        and orders.buyer_id = (select auth.uid())
        and orders.payment_status = 'paid'
    )
  );
