-- ============================================================
-- Glowmarket Skincare E-Commerce — Supabase Schema & RLS
-- Run this entire file in Supabase Dashboard -> SQL Editor
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Security-definer helper to avoid recursive RLS checks
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Automatically create a customer profile whenever a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case
      when lower(coalesce(new.email, '')) = 'zafarmuhammadmuneeb63@gmail.com' then 'admin'
      else 'customer'
    end
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
      role = case
        when lower(coalesce(excluded.email, '')) = 'zafarmuhammadmuneeb63@gmail.com' then 'admin'
        else public.profiles.role
      end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 2. CATEGORIES
-- ------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 3. PRODUCTS
-- ------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  subtitle text,
  description text not null,
  price_cents integer not null check (price_cents >= 0),
  stock integer not null default 0 check (stock >= 0),
  volume_ml text,
  skin_type text not null default 'All Skin Types',
  key_ingredients text[] not null default '{}',
  how_to_use text,
  image_url text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  rating numeric(2,1) not null default 4.8 check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_featured_idx on public.products(is_active, is_featured);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- 4. CART ITEMS
-- ------------------------------------------------------------
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0 and quantity <= 50),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists cart_items_user_idx on public.cart_items(user_id);

-- ------------------------------------------------------------
-- 5. ORDERS & ORDER ITEMS
-- ------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  shipping_address text not null,
  shipping_city text not null,
  shipping_postal_code text not null,
  shipping_country text not null default 'United States',
  subtotal_cents integer not null check (subtotal_cents >= 0),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'USD',
  payment_method text not null default 'Simulated Payment',
  payment_status text not null default 'paid' check (payment_status in ('paid', 'pending', 'refunded')),
  status text not null default 'paid' check (status in ('paid', 'processing', 'shipped', 'delivered', 'cancelled')),
  user_confirmed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders(user_id, created_at desc);

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_slug text,
  product_image text,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity > 0)
);

create index if not exists order_items_order_idx on public.order_items(order_id);

-- ------------------------------------------------------------
-- 6. ATOMIC CHECKOUT FUNCTION (server-computed totals + stock)
-- ------------------------------------------------------------
create or replace function public.create_order_from_cart(
  p_customer_name text,
  p_customer_email text,
  p_shipping_address text,
  p_shipping_city text,
  p_shipping_postal_code text,
  p_shipping_country text,
  p_payment_method text default 'Simulated Card',
  p_user_confirmed boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_item record;
  v_subtotal integer := 0;
  v_shipping integer := 0;
  v_total integer := 0;
  v_order_id uuid;
  v_order_number text;
  v_count integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required to complete checkout.';
  end if;

  if not p_user_confirmed then
    raise exception 'Explicit user confirmation is required before payment.';
  end if;

  -- Lock products referenced in the user's cart and validate stock
  for v_item in
    select
      c.product_id,
      c.quantity,
      p.name,
      p.slug,
      p.image_url,
      p.price_cents,
      p.stock,
      p.is_active
    from public.cart_items c
    join public.products p on p.id = c.product_id
    where c.user_id = v_user_id
    order by p.id
    for update of p
  loop
    v_count := v_count + 1;

    if not v_item.is_active then
      raise exception 'Product "%" is no longer available.', v_item.name;
    end if;

    if v_item.stock < v_item.quantity then
      raise exception 'Insufficient stock for "%" (only % left).', v_item.name, v_item.stock;
    end if;

    v_subtotal := v_subtotal + (v_item.price_cents * v_item.quantity);
  end loop;

  if v_count = 0 then
    raise exception 'Your cart is empty.';
  end if;

  -- Free shipping on orders $75 or more
  if v_subtotal >= 7500 then
    v_shipping := 0;
  else
    v_shipping := 800;
  end if;

  v_total := v_subtotal + v_shipping;
  v_order_number := 'GM-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (
    order_number,
    user_id,
    customer_name,
    customer_email,
    shipping_address,
    shipping_city,
    shipping_postal_code,
    shipping_country,
    subtotal_cents,
    shipping_cents,
    total_cents,
    currency,
    payment_method,
    payment_status,
    status,
    user_confirmed
  )
  values (
    v_order_number,
    v_user_id,
    trim(p_customer_name),
    trim(p_customer_email),
    trim(p_shipping_address),
    trim(p_shipping_city),
    trim(p_shipping_postal_code),
    coalesce(nullif(trim(p_shipping_country), ''), 'United States'),
    v_subtotal,
    v_shipping,
    v_total,
    'USD',
    coalesce(nullif(trim(p_payment_method), ''), 'Simulated Card'),
    'paid',
    'paid',
    true
  )
  returning id into v_order_id;

  -- Snapshot items & decrement stock
  for v_item in
    select
      c.product_id,
      c.quantity,
      p.name,
      p.slug,
      p.image_url,
      p.price_cents
    from public.cart_items c
    join public.products p on p.id = c.product_id
    where c.user_id = v_user_id
  loop
    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      product_slug,
      product_image,
      unit_price_cents,
      quantity
    )
    values (
      v_order_id,
      v_item.product_id,
      v_item.name,
      v_item.slug,
      v_item.image_url,
      v_item.price_cents,
      v_item.quantity
    );

    update public.products
    set stock = stock - v_item.quantity
    where id = v_item.product_id;
  end loop;

  -- Clear user cart
  delete from public.cart_items where user_id = v_user_id;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal_cents', v_subtotal,
    'shipping_cents', v_shipping,
    'total_cents', v_total,
    'status', 'paid',
    'payment_status', 'paid'
  );
end;
$$;

grant execute on function public.create_order_from_cart(text, text, text, text, text, text, text, boolean) to authenticated;

-- ------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- PROFILES
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile name" on public.profiles;
create policy "Users can update own profile name"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- CATEGORIES
drop policy if exists "Public can view categories" on public.categories;
create policy "Public can view categories"
  on public.categories for select
  using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products"
  on public.products for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- CART ITEMS
drop policy if exists "Users manage own cart" on public.cart_items;
create policy "Users manage own cart"
  on public.cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ORDERS
drop policy if exists "Users view own orders" on public.orders;
create policy "Users view own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- ORDER ITEMS
drop policy if exists "Users view own order items" on public.order_items;
create policy "Users view own order items"
  on public.order_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- 8. STORAGE BUCKET FOR PRODUCT IMAGES (Optional Admin Uploads)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());
