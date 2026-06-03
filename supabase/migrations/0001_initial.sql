-- Jiha Studios — initial schema
-- Run this in Supabase SQL editor.

create extension if not exists "pgcrypto";

-- ============ ENUMS ============
create type booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed', 'no_show');
create type room_type as enum ('photography', 'podcast', 'content');
create type staff_role as enum ('photographer', 'videographer', 'editor', 'engineer', 'assistant', 'manager');
create type equipment_status as enum ('available', 'in_use', 'maintenance', 'lost');
create type invoice_status as enum ('draft', 'sent', 'paid', 'overdue', 'void');
create type payment_method as enum ('cash', 'transfer', 'paystack', 'pos', 'other');

-- ============ TABLES ============
create table rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type room_type not null,
  capacity int default 1,
  hourly_rate numeric(12,2),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  room_type room_type not null,
  duration_minutes int not null,
  price numeric(12,2) not null,
  deposit_amount numeric(12,2) not null default 0,
  image_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  instagram text,
  birthday date,
  tags text[] default '{}',
  notes text,
  created_at timestamptz not null default now(),
  unique (phone)
);
create index clients_full_name_idx on clients using gin (to_tsvector('simple', full_name));

create table staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  phone text,
  email text,
  role staff_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete restrict,
  service_id uuid not null references services(id) on delete restrict,
  room_id uuid not null references rooms(id) on delete restrict,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status booking_status not null default 'pending',
  total_amount numeric(12,2) not null,
  deposit_amount numeric(12,2) not null default 0,
  deposit_paid boolean not null default false,
  deposit_paid_at timestamptz,
  paystack_reference text,
  notes text,
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);
create index bookings_start_at_idx on bookings (start_at);
create index bookings_room_idx on bookings (room_id, start_at);
create index bookings_client_idx on bookings (client_id);

-- Stop double-booking the same room. Uses GiST on a tstzrange.
create extension if not exists btree_gist;
alter table bookings add column tsrange tstzrange
  generated always as (tstzrange(start_at, end_at, '[)')) stored;
alter table bookings add constraint bookings_no_room_overlap
  exclude using gist (
    room_id with =,
    tsrange with &&
  ) where (status in ('pending','confirmed','completed'));

create table staff_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  staff_id uuid not null references staff(id) on delete restrict,
  role staff_role not null,
  unique (booking_id, staff_id)
);
create index staff_assignments_staff_idx on staff_assignments (staff_id);

create table equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  serial text,
  status equipment_status not null default 'available',
  notes text,
  created_at timestamptz not null default now()
);

create table equipment_checkouts (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references equipment(id) on delete restrict,
  booking_id uuid references bookings(id) on delete set null,
  checked_out_to_staff_id uuid references staff(id) on delete set null,
  checked_out_at timestamptz not null default now(),
  checked_in_at timestamptz,
  condition_notes text
);
create index equipment_checkouts_open_idx on equipment_checkouts (equipment_id)
  where checked_in_at is null;

create table invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  booking_id uuid references bookings(id) on delete set null,
  client_id uuid not null references clients(id) on delete restrict,
  status invoice_status not null default 'draft',
  issued_at date not null default current_date,
  due_at date,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index invoices_client_idx on invoices (client_id);

create table invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null,
  amount numeric(12,2) generated always as (quantity * unit_price) stored
);
create index invoice_items_invoice_idx on invoice_items (invoice_id);

create table payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references invoices(id) on delete set null,
  booking_id uuid references bookings(id) on delete set null,
  amount numeric(12,2) not null,
  method payment_method not null,
  reference text,
  paid_at timestamptz not null default now(),
  notes text
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text,
  amount numeric(12,2) not null,
  spent_on date not null default current_date,
  vendor text,
  receipt_url text,
  paid_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index expenses_spent_on_idx on expenses (spent_on);

-- ============ INVOICE NUMBER GENERATOR ============
create sequence if not exists invoice_seq start 1;
create or replace function gen_invoice_number() returns text language sql as $$
  select 'INV-' || to_char(now(), 'YYYYMM') || '-' || lpad(nextval('invoice_seq')::text, 4, '0');
$$;

-- ============ ROW LEVEL SECURITY ============
-- Public can insert clients + bookings (booking flow). Everything else is admin-only.
alter table rooms enable row level security;
alter table services enable row level security;
alter table clients enable row level security;
alter table staff enable row level security;
alter table bookings enable row level security;
alter table staff_assignments enable row level security;
alter table equipment enable row level security;
alter table equipment_checkouts enable row level security;
alter table invoices enable row level security;
alter table invoice_items enable row level security;
alter table payments enable row level security;
alter table expenses enable row level security;

-- Public can read active services + rooms (for booking page)
create policy "public read services" on services for select using (active = true);
create policy "public read rooms" on rooms for select using (active = true);

-- Public can read bookings only to compute availability (no PII columns exposed via API by default)
create policy "public read bookings for availability" on bookings for select using (true);

-- Public can insert clients (booking flow)
create policy "public insert client" on clients for insert with check (true);
-- Public can insert pending bookings
create policy "public insert booking" on bookings for insert with check (status = 'pending');

-- Authenticated (admin) full access — assumes any logged in user is staff
create policy "admin all rooms" on rooms for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all services" on services for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all clients" on clients for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all staff" on staff for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all bookings" on bookings for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all staff_assignments" on staff_assignments for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all equipment" on equipment for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all equipment_checkouts" on equipment_checkouts for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all invoices" on invoices for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all invoice_items" on invoice_items for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all payments" on payments for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "admin all expenses" on expenses for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ============ SEED DATA ============
insert into rooms (name, type, capacity, hourly_rate) values
  ('Photography Studio A', 'photography', 6, 15000),
  ('Podcast Booth', 'podcast', 4, 10000),
  ('Content Room', 'content', 3, 8000);

insert into services (name, description, room_type, duration_minutes, price, deposit_amount, sort_order) values
  ('Portrait Session', '1-hour portrait shoot with edited photos', 'photography', 60, 50000, 15000, 1),
  ('Brand Shoot', 'Half-day brand photography session', 'photography', 240, 150000, 50000, 2),
  ('Podcast Recording', '2-hour podcast session with engineer', 'podcast', 120, 40000, 15000, 3),
  ('Content Creation Day', 'Full day content room access', 'content', 480, 80000, 25000, 4);
