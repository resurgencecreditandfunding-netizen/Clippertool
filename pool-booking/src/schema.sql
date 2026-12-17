-- Idempotent schema. Runs on every start and with `npm run migrate`.
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  token text not null,
  month text not null,
  option text not null,
  condition text not null,
  pool_length numeric,
  pool_width numeric,
  pool_size_unknown boolean not null default false,
  zip text not null,
  county text,
  in_service_area boolean not null,
  photos jsonb not null default '[]',
  name text not null,
  phone text not null,
  email text not null,
  address text not null,
  wants_estimate boolean not null default false,
  utm jsonb not null default '{}',
  meta jsonb not null default '{}',
  admin_notes text not null default ''
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  slot_date date not null,
  status text not null check (status in ('reserved', 'confirmed', 'released')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reminder_sent_at timestamptz,
  history jsonb not null default '[]'
);

-- One job per slot, enforced by the database. A released booking frees the slot.
create unique index if not exists bookings_one_per_slot on bookings (slot_date) where status <> 'released';
-- One active booking per lead.
create unique index if not exists bookings_one_per_lead on bookings (lead_id) where status <> 'released';
create index if not exists leads_created_idx on leads (created_at desc);

-- Estimate requests from the website service funnels and contact form.
create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  service text not null,
  answers jsonb not null default '{}',
  zip text not null,
  county text,
  in_service_area boolean not null,
  photos jsonb not null default '[]',
  name text not null,
  phone text not null,
  email text not null,
  address text not null default '',
  message text not null default '',
  contact_pref text not null default 'call',
  utm jsonb not null default '{}',
  meta jsonb not null default '{}',
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  admin_notes text not null default ''
);
create index if not exists inquiries_created_idx on inquiries (created_at desc);

-- Finish and tile picked on the resurfacing special.
alter table leads add column if not exists finish text;
alter table leads add column if not exists tile text;
alter table leads add column if not exists tile2 text;
alter table leads add column if not exists spa boolean not null default false;
alter table bookings add column if not exists owner_reminder_sent_at timestamptz;

-- Referral codes: yard signs (one per job site) and customer share links.
create table if not exists ref_codes (
  code text primary key,
  kind text not null check (kind in ('sign', 'link')),
  offer text not null,
  label text not null default '',
  referrer_name text not null default '',
  referrer_email text not null default '',
  referrer_phone text not null default '',
  lead_id uuid references leads(id) on delete set null,
  active boolean not null default true,
  scans integer not null default 0,
  last_scan_at timestamptz,
  created_at timestamptz not null default now()
);
alter table leads add column if not exists ref_code text;
alter table leads add column if not exists ref_reward_paid_at timestamptz;
alter table inquiries add column if not exists ref_code text;
alter table inquiries add column if not exists ref_reward_paid_at timestamptz;
create index if not exists leads_ref_idx on leads (ref_code) where ref_code is not null;
create index if not exists inquiries_ref_idx on inquiries (ref_code) where ref_code is not null;
