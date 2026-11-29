-- =============================================================================
-- Personal Command Center - Supabase PostgreSQL Schema
-- Run this migration in your Supabase SQL Editor
-- =============================================================================

-- Enable pgcrypto if not already enabled (for gen_random_uuid())
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Transactions Table (Pelacak Keuangan Pribadi)
-- -----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('income', 'expense', 'saving')),
  category text not null,
  amount integer not null check (amount > 0),
  note text,
  transaction_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_date
  on public.transactions (transaction_date desc, created_at desc);

create index if not exists idx_transactions_type
  on public.transactions (type);

-- -----------------------------------------------------------------------------
-- 2. Daily Activities Table (Aktivitas & Rutinitas Harian)
-- -----------------------------------------------------------------------------
create table if not exists public.daily_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  activity_date date not null default current_date,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_daily_activities_date
  on public.daily_activities (activity_date desc, created_at asc);

create index if not exists idx_daily_activities_status
  on public.daily_activities (status);

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- Enabled by default with no public anon policies: all access goes strictly
-- through Next.js server-side Route Handlers using SUPABASE_SERVICE_ROLE_KEY.
-- -----------------------------------------------------------------------------
alter table public.transactions enable row level security;
alter table public.daily_activities enable row level security;
