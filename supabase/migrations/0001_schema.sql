-- SantaCraft schema. All money columns are integer PAISE.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────── people / access ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin','helper')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null check (role in ('admin','helper')) default 'helper',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- First person to sign in becomes admin; later users only get access if invited.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.staff_invites%rowtype;
begin
  if not exists (select 1 from public.profiles where role = 'admin') then
    insert into public.profiles(id, email, role) values (new.id, lower(new.email), 'admin');
  else
    select * into inv from public.staff_invites where email = lower(new.email);
    if found then
      insert into public.profiles(id, email, role) values (new.id, lower(new.email), inv.role);
    end if;
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid()) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

-- ───────── settings & templates ─────────
create table public.settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'SantaCraft',
  whatsapp_number text not null default '9999999999',   -- 10 digit
  upi_id text not null default 'yourname@upi',
  payee_name text not null default 'SantaCraft',
  tiers jsonb not null default '[{"label":"Classic","price_paise":29900},{"label":"Special","price_paise":34900},{"label":"Premium","price_paise":39900}]',
  allow_custom_tier boolean not null default true,
  advance_percent int not null default 50 check (advance_percent between 0 and 100),
  goal_paise bigint not null default 100000,
  goal_end_date date not null default make_date(extract(year from now())::int, 12, 31),
  order_cutoff_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1);

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('whatsapp','gift_note')),
  title text not null,
  body text not null,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────── suppliers, items, bundles ─────────
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text,
  phone text,
  location text,
  sells text,
  price_notes text,
  rating int check (rating between 1 and 5),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'other' check (category in ('mug','ornament','chocolate','snack','plant','candle','packaging','other')),
  photo_path text,
  cost_paise int not null default 0 check (cost_paise >= 0),
  stock_qty int not null default 0,
  unit text not null default 'pcs',
  reorder_level int not null default 0,
  supplier_id uuid references public.suppliers(id) on delete set null,
  notes text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gift_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_paise int not null default 0 check (price_paise >= 0),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gift_template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.gift_templates(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete cascade,
  qty int not null default 1 check (qty > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (template_id, item_id)
);

-- ───────── ambassadors ─────────
create table public.ambassadors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  code text not null unique,
  commission_paise int not null default 3000 check (commission_paise >= 0),
  active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────── orders ─────────
create sequence public.order_no_seq start 1;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('SS-' || lpad(nextval('public.order_no_seq')::text, 4, '0')),
  public_token text not null unique default (replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')),
  status text not null default 'NEW' check (status in ('NEW','ADVANCE_PAID','SOURCING','PACKING','READY','DELIVERED','CANCELLED')),
  buyer_name text not null,
  buyer_phone text not null check (buyer_phone ~ '^[6-9][0-9]{9}$'),
  company text,
  colleague_name text not null,
  likes text[] not null default '{}',
  likes_other text,
  funny_detail text,
  tier_label text not null,
  price_paise int not null check (price_paise >= 0),
  advance_paise int not null check (advance_paise >= 0),
  delivery_date date not null,
  delivery_type text not null default 'delivery' check (delivery_type in ('delivery','pickup')),
  address text,
  notes text,
  ref_code text,
  ambassador_id uuid references public.ambassadors(id) on delete set null,
  commission_paise int not null default 0,
  commission_paid boolean not null default false,
  gift_template_id uuid references public.gift_templates(id) on delete set null,
  gift_note text,
  photo_paths text[] not null default '{}',
  stock_deducted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_idx on public.orders(status) where deleted_at is null;
create index orders_delivery_idx on public.orders(delivery_date);
create index orders_phone_idx on public.orders(buyer_phone);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  name text not null,
  qty int not null default 1 check (qty > 0),
  unit_cost_paise int not null default 0 check (unit_cost_paise >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items(order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('advance','balance','other')),
  amount_paise int not null check (amount_paise >= 0),
  upi_ref text,
  paid_at timestamptz,            -- null = unpaid
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments(order_id);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null default 'status',
  from_status text,
  to_status text,
  message text,
  actor uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events(order_id);

-- ───────── stock & money ─────────
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category text not null check (category in ('stock','packaging','delivery','printing','marketing','other')),
  amount_paise int not null check (amount_paise >= 0),
  note text,
  receipt_path text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  delta int not null,
  reason text not null check (reason in ('purchase','used_in_order','damaged','correction','order_cancelled')),
  order_id uuid references public.orders(id) on delete set null,
  expense_id uuid references public.expenses(id) on delete set null,
  note text,
  actor uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index stock_movements_item_idx on public.stock_movements(item_id, created_at desc);

-- ───────── ideas ─────────
create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text,
  tags text[] not null default '{}',
  status text not null default 'IDEA' check (status in ('IDEA','TRYING','DONE','DROPPED')),
  pinned boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────── spam protection ─────────
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 0
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','staff_invites','settings','message_templates','suppliers','items','gift_templates','gift_template_items','ambassadors','orders','order_items','payments','order_events','expenses','stock_movements','ideas']
  loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Customers = buyers merged by phone number. security_invoker => RLS of the caller applies.
create view public.customers with (security_invoker = true) as
select
  buyer_phone as phone,
  (array_agg(buyer_name order by created_at desc))[1] as name,
  (array_agg(company order by created_at desc))[1] as company,
  count(*) filter (where status <> 'CANCELLED') as orders_count,
  coalesce(sum(price_paise) filter (where status <> 'CANCELLED'), 0) as total_spent_paise,
  max(created_at) as last_order_at
from public.orders
where deleted_at is null
group by buyer_phone;
