-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: contracts, milestones, freelancer_payout_details
-- Phase 4 (milestone payments) + supporting schema for Phase 5 (AI PM)
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Enums ─────────────────────────────────────────────────────────────────────

do $$
begin
  create type public.contract_status as enum ('active', 'completed', 'cancelled');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.milestone_status as enum (
    'pending',    -- created, not yet funded
    'funded',     -- client paid; platform holds funds
    'submitted',  -- freelancer marked work delivered
    'approved',   -- client approved; payout triggered
    'paid',       -- payout confirmed sent to freelancer
    'disputed'    -- either party raised a dispute; manual resolution required
  );
exception
  when duplicate_object then null;
end $$;

-- ── contracts ─────────────────────────────────────────────────────────────────
-- Links a project brief to a specific freelancer. The client and freelancer
-- agree on a total amount which must be covered by the sum of milestones.
--
-- client_id    → auth.users.id  (same pattern as project_briefs.user_id)
-- freelancer_id → freelancer_profiles.id  (same pattern as matches.freelancer_id)

create table if not exists public.contracts (
  id              uuid primary key default gen_random_uuid(),
  brief_id        uuid not null references public.project_briefs(id) on delete restrict,
  client_id       uuid not null references auth.users(id) on delete restrict,
  freelancer_id   uuid not null references public.freelancer_profiles(id) on delete restrict,
  total_amount    numeric(12,2) not null check (total_amount > 0),
  status          public.contract_status not null default 'active',
  -- Optional: AI-generated project plan stored as structured JSON.
  -- Format: { suggestedMilestones: [{ title, description, amount }] }
  ai_project_plan jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  -- One contract per (brief × freelancer) — prevents duplicate contracts.
  unique (brief_id, freelancer_id)
);

-- ── milestones ────────────────────────────────────────────────────────────────
-- Each milestone represents a deliverable with a defined amount.
-- The sum of milestone amounts MUST equal contracts.total_amount.
-- This constraint is enforced at the application layer (not DB) to allow
-- partial milestone creation during the creation wizard.

create table if not exists public.milestones (
  id              uuid primary key default gen_random_uuid(),
  contract_id     uuid not null references public.contracts(id) on delete cascade,
  title           text not null,
  description     text not null default '',
  amount          numeric(12,2) not null check (amount > 0),
  status          public.milestone_status not null default 'pending',
  due_date        date,

  -- Payment tracking — populated when client funds this milestone.
  -- In production: razorpay_order_id comes from Razorpay Orders API;
  -- razorpay_payment_id comes from the verified webhook callback.
  -- In mock mode: these are set to synthetic IDs by mockFundMilestone().
  razorpay_order_id   text,
  razorpay_payment_id text,

  -- Dispute tracking — populated when either party raises a dispute.
  dispute_note    text,
  disputed_by     uuid references auth.users(id),
  disputed_at     timestamptz,

  -- Payout tracking — populated when payout is initiated/confirmed.
  -- In production: razorpay_payout_id comes from RazorpayX Payouts API.
  -- In mock mode: set to a synthetic ID by mockInitiatePayout().
  razorpay_payout_id  text,
  payout_error        text,  -- non-null = payout attempted but failed; do NOT mark as paid

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ── freelancer_payout_details ─────────────────────────────────────────────────
-- Stored separately from freelancer_profiles because freelancer_profiles has
-- a public-read RLS policy (freelancers_select_public). Bank account and UPI
-- details must NEVER be visible to other users.
--
-- One row per freelancer. In production, this data should be treated as PII
-- and ideally encrypted at rest or stored via a vault.

create table if not exists public.freelancer_payout_details (
  id              uuid primary key default gen_random_uuid(),
  freelancer_id   uuid not null unique references public.freelancer_profiles(id) on delete cascade,
  user_id         uuid not null unique references auth.users(id) on delete cascade,

  -- Only one of upi_id or bank_* should be populated per row.
  upi_id          text,
  bank_account_number  text,
  bank_ifsc            text,
  bank_account_name    text,

  -- In production: razorpay_contact_id and razorpay_fund_account_id
  -- are returned by the RazorpayX API when a contact + fund account are created.
  -- These are needed to initiate payouts. Store them here after registration.
  razorpay_contact_id       text,
  razorpay_fund_account_id  text,

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint payout_details_has_method check (
    upi_id is not null or bank_account_number is not null
  )
);

-- ── updated_at triggers ────────────────────────────────────────────────────────

drop trigger if exists touch_contracts_updated_at on public.contracts;
create trigger touch_contracts_updated_at
before update on public.contracts
for each row execute function public.touch_updated_at();

drop trigger if exists touch_milestones_updated_at on public.milestones;
create trigger touch_milestones_updated_at
before update on public.milestones
for each row execute function public.touch_updated_at();

drop trigger if exists touch_payout_details_updated_at on public.freelancer_payout_details;
create trigger touch_payout_details_updated_at
before update on public.freelancer_payout_details
for each row execute function public.touch_updated_at();

-- ── RLS ───────────────────────────────────────────────────────────────────────

alter table public.contracts enable row level security;
alter table public.milestones enable row level security;
alter table public.freelancer_payout_details enable row level security;

-- contracts: only the client or the freelancer on the contract can see it.
drop policy if exists "contracts_select_parties" on public.contracts;
create policy "contracts_select_parties"
on public.contracts for select
using (
  auth.uid() = client_id
  or exists (
    select 1 from public.freelancer_profiles fp
    where fp.id = contracts.freelancer_id and fp.user_id = auth.uid()
  )
);

-- contracts: only the client can create a contract (for their own brief).
drop policy if exists "contracts_insert_client" on public.contracts;
create policy "contracts_insert_client"
on public.contracts for insert
with check (
  auth.uid() = client_id
  and exists (
    select 1 from public.project_briefs pb
    where pb.id = contracts.brief_id and pb.user_id = auth.uid()
  )
);

-- contracts: status updates allowed by client (cancel) or system logic only.
-- No direct client/freelancer update beyond what the application enforces.
drop policy if exists "contracts_update_client" on public.contracts;
create policy "contracts_update_client"
on public.contracts for update
using (auth.uid() = client_id)
with check (auth.uid() = client_id);

-- milestones: visible to both parties on the contract.
drop policy if exists "milestones_select_parties" on public.milestones;
create policy "milestones_select_parties"
on public.milestones for select
using (
  exists (
    select 1 from public.contracts c
    where c.id = milestones.contract_id
    and (
      c.client_id = auth.uid()
      or exists (
        select 1 from public.freelancer_profiles fp
        where fp.id = c.freelancer_id and fp.user_id = auth.uid()
      )
    )
  )
);

-- milestones: only the client can insert (they define the payment plan).
drop policy if exists "milestones_insert_client" on public.milestones;
create policy "milestones_insert_client"
on public.milestones for insert
with check (
  exists (
    select 1 from public.contracts c
    where c.id = milestones.contract_id and c.client_id = auth.uid()
  )
);

-- milestones: status transitions allowed by both parties, but enforced at
-- the application layer — the DB policy permits the update, the app verifies
-- the specific transition is valid for the calling user's role.
drop policy if exists "milestones_update_parties" on public.milestones;
create policy "milestones_update_parties"
on public.milestones for update
using (
  exists (
    select 1 from public.contracts c
    where c.id = milestones.contract_id
    and (
      c.client_id = auth.uid()
      or exists (
        select 1 from public.freelancer_profiles fp
        where fp.id = c.freelancer_id and fp.user_id = auth.uid()
      )
    )
  )
);

-- payout details: only the freelancer themselves can see or modify.
drop policy if exists "payout_details_select_own" on public.freelancer_payout_details;
create policy "payout_details_select_own"
on public.freelancer_payout_details for select
using (auth.uid() = user_id);

drop policy if exists "payout_details_insert_own" on public.freelancer_payout_details;
create policy "payout_details_insert_own"
on public.freelancer_payout_details for insert
with check (auth.uid() = user_id);

drop policy if exists "payout_details_update_own" on public.freelancer_payout_details;
create policy "payout_details_update_own"
on public.freelancer_payout_details for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
