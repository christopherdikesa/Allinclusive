-- Allinclusive package engine completion.
-- Applied to Supabase project luce agent. Safe additive changes; existing package tables are preserved.
alter table public.package_searches
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists destination_city text,
  add column if not exists origin_city text,
  add column if not exists adults_count integer not null default 1 check (adults_count >= 1),
  add column if not exists children_count integer not null default 0 check (children_count >= 0),
  add column if not exists infants_count integer not null default 0 check (infants_count >= 0),
  add column if not exists currency char(3) not null default 'USD',
  add column if not exists search_payload jsonb not null default '{}'::jsonb,
  add column if not exists expires_at timestamptz;

do $$ begin
  alter table public.package_searches add constraint package_searches_organization_fk
    foreign key (organization_id) references public.organizations(id) on delete cascade;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.package_searches add constraint package_searches_dates_check check (return_date > departure_date);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.package_pricing_rules add constraint package_pricing_rules_organization_fk
    foreign key (organization_id) references public.organizations(id) on delete cascade;
exception when duplicate_object then null; end $$;

create table if not exists public.package_quotes (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  search_id uuid not null references public.package_searches(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','priced','sent','accepted','expired','cancelled','booked')),
  currency char(3) not null default 'USD', subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  margin_total numeric(12,2) not null default 0 check (margin_total >= 0), total numeric(12,2) not null default 0 check (total >= 0),
  valid_until timestamptz, pricing_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
do $$ begin
  alter table public.package_quote_items add constraint package_quote_items_quote_fk
    foreign key (package_quote_id) references public.package_quotes(id) on delete cascade;
exception when duplicate_object then null; end $$;

create table if not exists public.package_provider_results (
  id uuid primary key default gen_random_uuid(), search_id uuid not null references public.package_searches(id) on delete cascade,
  provider text not null, component_type text not null check (component_type in ('flight','hotel','activity','transfer','insurance')),
  provider_reference text, result_payload jsonb not null default '{}'::jsonb, currency char(3),
  total_price numeric(12,2) check (total_price is null or total_price >= 0),
  retrieved_at timestamptz not null default now(), expires_at timestamptz, is_selected boolean not null default false
);
create table if not exists public.package_price_snapshots (
  id uuid primary key default gen_random_uuid(), quote_id uuid not null references public.package_quotes(id) on delete cascade,
  provider text, component_type text not null check (component_type in ('flight','hotel','activity','transfer','insurance')),
  provider_reference text, currency char(3) not null default 'USD', cost numeric(12,2) not null check (cost >= 0),
  selling_price numeric(12,2) not null check (selling_price >= 0), source_payload jsonb not null default '{}'::jsonb,
  checked_at timestamptz not null default now(), expires_at timestamptz
);
create table if not exists public.package_provider_bookings (
  id uuid primary key default gen_random_uuid(), quote_id uuid not null references public.package_quotes(id) on delete restrict,
  quote_item_id uuid references public.package_quote_items(id) on delete set null, provider text not null,
  provider_booking_reference text, component_type text not null check (component_type in ('flight','hotel','activity','transfer','insurance')),
  status text not null default 'pending' check (status in ('pending','confirmed','failed','cancelled','refunded')),
  booking_payload jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.package_quote_room_allocations (
  id uuid primary key default gen_random_uuid(), quote_id uuid not null references public.package_quotes(id) on delete cascade,
  room_request_id uuid references public.package_room_requests(id) on delete set null, room_number integer not null check (room_number > 0),
  provider_room_code text, room_name text, occupancy jsonb not null default '{}'::jsonb,
  price numeric(12,2) check (price is null or price >= 0), currency char(3) not null default 'USD',
  provider_payload jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create index if not exists package_searches_org_created_idx on public.package_searches(organization_id,created_at desc);
create index if not exists package_travelers_search_idx on public.package_travelers(search_id);
create index if not exists package_room_requests_search_idx on public.package_room_requests(search_id);
create index if not exists package_quotes_org_created_idx on public.package_quotes(organization_id,created_at desc);
create index if not exists package_provider_results_search_idx on public.package_provider_results(search_id,component_type,retrieved_at desc);
create index if not exists package_price_snapshots_quote_idx on public.package_price_snapshots(quote_id,checked_at desc);
create index if not exists package_provider_bookings_quote_idx on public.package_provider_bookings(quote_id);

alter table public.package_searches enable row level security;
alter table public.package_travelers enable row level security;
alter table public.package_room_requests enable row level security;
alter table public.package_room_occupants enable row level security;
alter table public.package_insurance_rates enable row level security;
alter table public.package_transfer_vehicles enable row level security;
alter table public.package_transfer_rates enable row level security;
alter table public.package_pricing_rules enable row level security;
alter table public.package_quote_items enable row level security;
alter table public.package_quotes enable row level security;
alter table public.package_provider_results enable row level security;
alter table public.package_price_snapshots enable row level security;
alter table public.package_provider_bookings enable row level security;
alter table public.package_quote_room_allocations enable row level security;

drop policy if exists package_searches_member_access on public.package_searches;
create policy package_searches_member_access on public.package_searches for all to authenticated
using (exists(select 1 from public.organization_members m where m.organization_id=package_searches.organization_id and m.user_id=(select auth.uid())))
with check (exists(select 1 from public.organization_members m where m.organization_id=package_searches.organization_id and m.user_id=(select auth.uid())));
drop policy if exists package_travelers_member_access on public.package_travelers;
create policy package_travelers_member_access on public.package_travelers for all to authenticated
using (exists(select 1 from public.package_searches s where s.id=package_travelers.search_id))
with check (exists(select 1 from public.package_searches s where s.id=package_travelers.search_id));
drop policy if exists package_room_requests_member_access on public.package_room_requests;
create policy package_room_requests_member_access on public.package_room_requests for all to authenticated
using (exists(select 1 from public.package_searches s where s.id=package_room_requests.search_id))
with check (exists(select 1 from public.package_searches s where s.id=package_room_requests.search_id));
drop policy if exists package_room_occupants_member_access on public.package_room_occupants;
create policy package_room_occupants_member_access on public.package_room_occupants for all to authenticated
using (exists(select 1 from public.package_room_requests r join public.package_searches s on s.id=r.search_id where r.id=package_room_occupants.room_request_id))
with check (exists(select 1 from public.package_room_requests r join public.package_searches s on s.id=r.search_id where r.id=package_room_occupants.room_request_id));
drop policy if exists package_quotes_member_access on public.package_quotes;
create policy package_quotes_member_access on public.package_quotes for all to authenticated
using (exists(select 1 from public.organization_members m where m.organization_id=package_quotes.organization_id and m.user_id=(select auth.uid())))
with check (exists(select 1 from public.organization_members m where m.organization_id=package_quotes.organization_id and m.user_id=(select auth.uid())));
drop policy if exists package_quote_items_member_access on public.package_quote_items;
create policy package_quote_items_member_access on public.package_quote_items for all to authenticated
using (exists(select 1 from public.package_quotes q where q.id=package_quote_items.package_quote_id))
with check (exists(select 1 from public.package_quotes q where q.id=package_quote_items.package_quote_id));
drop policy if exists package_provider_results_member_access on public.package_provider_results;
create policy package_provider_results_member_access on public.package_provider_results for all to authenticated
using (exists(select 1 from public.package_searches s where s.id=package_provider_results.search_id))
with check (exists(select 1 from public.package_searches s where s.id=package_provider_results.search_id));
drop policy if exists package_price_snapshots_member_access on public.package_price_snapshots;
create policy package_price_snapshots_member_access on public.package_price_snapshots for all to authenticated
using (exists(select 1 from public.package_quotes q where q.id=package_price_snapshots.quote_id))
with check (exists(select 1 from public.package_quotes q where q.id=package_price_snapshots.quote_id));
drop policy if exists package_provider_bookings_member_access on public.package_provider_bookings;
create policy package_provider_bookings_member_access on public.package_provider_bookings for all to authenticated
using (exists(select 1 from public.package_quotes q where q.id=package_provider_bookings.quote_id))
with check (exists(select 1 from public.package_quotes q where q.id=package_provider_bookings.quote_id));
drop policy if exists package_quote_room_allocations_member_access on public.package_quote_room_allocations;
create policy package_quote_room_allocations_member_access on public.package_quote_room_allocations for all to authenticated
using (exists(select 1 from public.package_quotes q where q.id=package_quote_room_allocations.quote_id))
with check (exists(select 1 from public.package_quotes q where q.id=package_quote_room_allocations.quote_id));

drop policy if exists package_insurance_rates_read on public.package_insurance_rates;
create policy package_insurance_rates_read on public.package_insurance_rates for select to authenticated using(true);
drop policy if exists package_transfer_vehicles_read on public.package_transfer_vehicles;
create policy package_transfer_vehicles_read on public.package_transfer_vehicles for select to authenticated using(true);
drop policy if exists package_transfer_rates_read on public.package_transfer_rates;
create policy package_transfer_rates_read on public.package_transfer_rates for select to authenticated using(true);
drop policy if exists package_pricing_rules_member_access on public.package_pricing_rules;
create policy package_pricing_rules_member_access on public.package_pricing_rules for all to authenticated
using (exists(select 1 from public.organization_members m where m.organization_id=package_pricing_rules.organization_id and m.user_id=(select auth.uid())))
with check (exists(select 1 from public.organization_members m where m.organization_id=package_pricing_rules.organization_id and m.user_id=(select auth.uid())));

grant select,insert,update,delete on public.package_searches,public.package_travelers,public.package_room_requests,public.package_room_occupants,
 public.package_pricing_rules,public.package_quotes,public.package_quote_items,public.package_provider_results,
 public.package_price_snapshots,public.package_provider_bookings,public.package_quote_room_allocations to authenticated;
grant select on public.package_insurance_rates,public.package_transfer_vehicles,public.package_transfer_rates to authenticated;
