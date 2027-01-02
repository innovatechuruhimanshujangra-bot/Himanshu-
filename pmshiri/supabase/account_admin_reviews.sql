alter table public.profiles
  add column if not exists is_banned boolean not null default false;

update public.profiles as profile
set role = 'seller'
where profile.role = 'buyer'
  and exists (
    select 1 from public.products
    where products.seller_id = profile.id
  );

create or replace function public.sync_profile_role_from_activity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_table_name = 'products' and tg_op = 'INSERT' then
    update public.profiles
    set role = 'seller'
    where id = new.seller_id
      and role in ('buyer', 'seller');
  elsif tg_table_name = 'orders' and tg_op = 'INSERT' then
    update public.profiles
    set role = 'buyer'
    where id = new.buyer_id
      and role in ('buyer', 'seller');
  end if;

  return new;
end;
$$;

revoke all on function public.sync_profile_role_from_activity() from public;

drop trigger if exists products_sync_seller_role on public.products;
create trigger products_sync_seller_role
  after insert on public.products
  for each row execute function public.sync_profile_role_from_activity();

drop trigger if exists orders_sync_buyer_role on public.orders;
create trigger orders_sync_buyer_role
  after insert on public.orders
  for each row execute function public.sync_profile_role_from_activity();

create or replace function public.is_marketplace_active()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and not is_banned
  );
$$;

revoke all on function public.is_marketplace_active() from public;
grant execute on function public.is_marketplace_active() to authenticated;

create or replace function public.guard_active_marketplace_account()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is not null
    and not (select public.is_marketplace_active()) then
    raise exception 'This account is currently banned from the marketplace.';
  end if;
  if tg_table_name = 'orders' and tg_op = 'INSERT' then
    if new.seller_id is not null and exists (
      select 1 from public.profiles
      where id = new.seller_id and is_banned
    ) then
      raise exception 'This seller is currently unavailable.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_active_marketplace_account() from public;

drop trigger if exists profiles_active_account_update on public.profiles;
create trigger profiles_active_account_update
  before update on public.profiles
  for each row execute function public.guard_active_marketplace_account();

drop trigger if exists products_active_account_write on public.products;
create trigger products_active_account_write
  before insert or update or delete on public.products
  for each row execute function public.guard_active_marketplace_account();

drop policy if exists "Sellers create pending listings" on public.products;
drop policy if exists "Active accounts create pending listings" on public.products;
create policy "Active accounts create pending listings"
  on public.products for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and status = 'pending'
    and (select public.is_marketplace_active())
  );

drop policy if exists "Sellers update pending listings" on public.products;
drop policy if exists "Active accounts update pending listings" on public.products;
create policy "Active accounts update pending listings"
  on public.products for update to authenticated
  using (
    seller_id = (select auth.uid())
    and (select public.is_marketplace_active())
    and status = 'pending'
  )
  with check (
    seller_id = (select auth.uid())
    and (select public.is_marketplace_active())
    and status in ('pending', 'approved')
    and (
      status = 'pending'
      or (
        preview_url is not null
        and (item_type <> 'digital' or private_file_path is not null)
      )
    )
  );

drop policy if exists "Sellers delete their own products" on public.products;
drop policy if exists "Active accounts delete their own products" on public.products;
create policy "Active accounts delete their own products"
  on public.products for delete to authenticated
  using (
    seller_id = (select auth.uid())
    and (select public.is_marketplace_active())
  );

drop trigger if exists orders_active_account_write on public.orders;
create trigger orders_active_account_write
  before insert or update or delete on public.orders
  for each row execute function public.guard_active_marketplace_account();

drop trigger if exists order_items_active_account_write on public.order_items;
create trigger order_items_active_account_write
  before insert or update or delete on public.order_items
  for each row execute function public.guard_active_marketplace_account();

drop trigger if exists delivery_tracking_active_account_write on public.delivery_tracking;
create trigger delivery_tracking_active_account_write
  before insert or update or delete on public.delivery_tracking
  for each row execute function public.guard_active_marketplace_account();

create or replace view public.public_products
with (security_barrier = true)
as
  select products.id, products.category, products.name, products.description,
         products.item_type, products.price, products.preview_url, products.created_at
  from public.products
  where products.status = 'approved'
    and not exists (
      select 1
      from public.profiles
      where profiles.id = products.seller_id
        and profiles.is_banned
    );

drop policy if exists "Sellers upload previews for their own listings" on storage.objects;
drop policy if exists "Active accounts upload previews for their own listings" on storage.objects;
create policy "Active accounts upload previews for their own listings"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-previews'
    and (select public.is_marketplace_active())
    and exists (
      select 1 from public.products
      where products.id::text = (storage.foldername(storage.objects.name))[1]
        and products.seller_id = (select auth.uid())
        and products.status = 'pending'
    )
  );

drop policy if exists "Sellers upload files for their own listings" on storage.objects;
drop policy if exists "Active accounts upload files for their own listings" on storage.objects;
create policy "Active accounts upload files for their own listings"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-files'
    and (select public.is_marketplace_active())
    and exists (
      select 1 from public.products
      where products.id::text = (storage.foldername(storage.objects.name))[1]
        and products.seller_id = (select auth.uid())
        and products.status = 'pending'
    )
  );

drop function if exists public.is_marketplace_seller();

drop policy if exists "Buyers download files for paid purchases" on storage.objects;
create policy "Buyers download files for paid purchases"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'product-files'
    and (select public.is_marketplace_active())
    and exists (
      select 1
      from public.order_items
      join public.orders on orders.id = order_items.order_id
      where order_items.product_id::text = (storage.foldername(storage.objects.name))[1]
        and orders.buyer_id = (select auth.uid())
        and orders.payment_status = 'paid'
    )
  );

create or replace function public.admin_list_accounts()
returns table (
  id uuid,
  email text,
  full_name text,
  mobile_number text,
  role text,
  is_banned boolean,
  created_at timestamptz,
  auth_created_at timestamptz,
  last_sign_in_at timestamptz,
  listing_count bigint,
  purchase_count bigint,
  sale_count bigint
)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access is required.';
  end if;

  return query
  select
    profiles.id,
    users.email::text,
    profiles.full_name,
    profiles.mobile_number,
    profiles.role,
    profiles.is_banned,
    profiles.created_at,
    users.created_at,
    users.last_sign_in_at,
    (select count(*) from public.products where products.seller_id = profiles.id),
    (select count(*) from public.orders where orders.buyer_id = profiles.id),
    (select count(*) from public.orders where orders.seller_id = profiles.id)
  from public.profiles
  join auth.users as users on users.id = profiles.id
  order by profiles.created_at desc;
end;
$$;

revoke all on function public.admin_list_accounts() from public;
grant execute on function public.admin_list_accounts() to authenticated;

create or replace function public.admin_update_account(
  p_user_id uuid,
  p_role text,
  p_is_banned boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Administrator access is required.';
  end if;
  if p_role is null or p_role not in ('buyer', 'seller') then
    raise exception 'Accounts can only be changed to buyer or seller.';
  end if;
  if p_is_banned is null then
    raise exception 'A ban status is required.';
  end if;

  update public.profiles
  set role = p_role,
      is_banned = p_is_banned
  where id = p_user_id
    and role <> 'admin';
  if not found then
    raise exception 'This account is unavailable or cannot be changed.';
  end if;
end;
$$;

revoke all on function public.admin_update_account(uuid, text, boolean) from public;
grant execute on function public.admin_update_account(uuid, text, boolean) to authenticated;

create table if not exists public.order_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique references public.orders (id) on delete set null,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists order_reviews_seller_idx
  on public.order_reviews (seller_id, created_at desc);

alter table public.order_reviews enable row level security;
revoke all on public.order_reviews from anon, authenticated;
grant select on public.order_reviews to authenticated;

drop policy if exists "Order parties and admins read reviews" on public.order_reviews;
create policy "Order parties and admins read reviews"
  on public.order_reviews for select to authenticated
  using (
    buyer_id = (select auth.uid())
    or seller_id = (select auth.uid())
    or (select public.is_admin())
  );

create or replace function public.submit_order_review(
  p_order_id uuid,
  p_rating smallint
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  order_seller_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to rate an order.';
  end if;
  if not (select public.is_marketplace_active()) then
    raise exception 'This account is currently banned from the marketplace.';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Choose a rating from 1 to 5 stars.';
  end if;

  select seller_id into order_seller_id
  from public.orders
  where id = p_order_id
    and buyer_id = (select auth.uid())
    and seller_id <> (select auth.uid())
    and order_status = 'completed';
  if not found or order_seller_id is null then
    raise exception 'Only completed purchases can be rated.';
  end if;

  insert into public.order_reviews (order_id, buyer_id, seller_id, rating)
  values (p_order_id, (select auth.uid()), order_seller_id, p_rating)
  on conflict (order_id) do nothing;
  if not found then
    raise exception 'This completed purchase has already been rated.';
  end if;
end;
$$;

revoke all on function public.submit_order_review(uuid, smallint) from public;
grant execute on function public.submit_order_review(uuid, smallint) to authenticated;

create table if not exists public.platform_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

alter table public.platform_reviews enable row level security;
revoke all on public.platform_reviews from anon, authenticated;
grant select on public.platform_reviews to authenticated;

drop policy if exists "Buyers and admins read platform reviews" on public.platform_reviews;
create policy "Buyers and admins read platform reviews"
  on public.platform_reviews for select to authenticated
  using (buyer_id = (select auth.uid()) or (select public.is_admin()));

create or replace view public.platform_rating_summary
with (security_barrier = true)
as
  select round(avg(rating)::numeric, 1) as average_rating,
         count(*)::integer as rating_count
  from public.platform_reviews;

grant select on public.platform_rating_summary to anon, authenticated;

create or replace function public.submit_platform_review(
  p_order_id uuid,
  p_rating smallint
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in is required to rate the platform.';
  end if;
  if not (select public.is_marketplace_active()) then
    raise exception 'This account is currently banned from the marketplace.';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Choose a rating from 1 to 5 stars.';
  end if;
  if not exists (
    select 1
    from public.orders
    where id = p_order_id
      and buyer_id = (select auth.uid())
      and order_status = 'completed'
  ) then
    raise exception 'Only completed purchases can rate the platform.';
  end if;

  insert into public.platform_reviews (order_id, buyer_id, rating)
  values (p_order_id, (select auth.uid()), p_rating)
  on conflict (order_id) do nothing;
  if not found then
    raise exception 'You have already rated the platform for this order.';
  end if;
end;
$$;

revoke all on function public.submit_platform_review(uuid, smallint) from public;
grant execute on function public.submit_platform_review(uuid, smallint) to authenticated;

notify pgrst, 'reload schema';