-- FrançaisJuridique.be: accounts, cohort membership, AI usage ledger.
-- Roles live in `memberships`, written only by the server (service role).
-- Nothing here trusts user-editable metadata.

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  locale text not null default 'nl-BE' check (locale in ('nl-BE', 'fr-BE')),
  created_at timestamptz not null default now()
);

create table public.memberships (
  user_id uuid not null references auth.users (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  role text not null check (role in ('student', 'teacher', 'admin')),
  invited_email text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, cohort_id)
);
create index memberships_cohort_idx on public.memberships (cohort_id);

-- One row per AI call. Token counts and cost only: never prompts or answers.
create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'tutor_turn' check (kind in ('tutor_turn')),
  model text not null,
  status text not null default 'reserved' check (status in ('reserved', 'settled', 'failed')),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cost_micro_eur bigint not null check (cost_micro_eur >= 0),
  created_at timestamptz not null default now()
);
create index usage_events_user_day_idx on public.usage_events (user_id, created_at);
create index usage_events_created_idx on public.usage_events (created_at);

-- Privileged actions (invite, revoke). No answer or message content.
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target text,
  created_at timestamptz not null default now()
);

alter table public.cohorts enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.usage_events enable row level security;
alter table public.audit_events enable row level security;

-- Explicit grants: anonymous visitors get nothing; signed-in users get the
-- minimum; all writes to memberships, usage and audit go through the server.
revoke all on public.cohorts, public.profiles, public.memberships,
  public.usage_events, public.audit_events from anon, authenticated;
grant select on public.cohorts, public.memberships, public.usage_events to authenticated;
grant select, insert on public.profiles to authenticated;
grant update (locale) on public.profiles to authenticated;
grant all on public.cohorts, public.profiles, public.memberships,
  public.usage_events, public.audit_events to service_role;

-- Helper used by policies. SECURITY DEFINER avoids a policy on memberships
-- having to query memberships under its own policy.
create function public.is_staff_of(p_cohort uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid())
      and m.cohort_id = p_cohort
      and m.role in ('teacher', 'admin')
      and m.revoked_at is null
  );
$$;
revoke execute on function public.is_staff_of(uuid) from public, anon;
grant execute on function public.is_staff_of(uuid) to authenticated, service_role;

create policy profiles_select_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy memberships_select_own on public.memberships
  for select to authenticated using (user_id = (select auth.uid()));
create policy memberships_select_staff on public.memberships
  for select to authenticated using (public.is_staff_of(cohort_id));

create policy cohorts_select_member on public.cohorts
  for select to authenticated using (
    exists (
      select 1 from public.memberships m
      where m.cohort_id = cohorts.id
        and m.user_id = (select auth.uid())
        and m.revoked_at is null
    )
  );

-- A student sees only their own usage rows. Staff get totals through
-- usage_summary_month(), never individual rows.
create policy usage_select_own on public.usage_events
  for select to authenticated using (user_id = (select auth.uid()));

-- audit_events: no policy for authenticated, so no access.

-- Atomic budget reservation. One advisory lock serialises all reservations,
-- so concurrent requests cannot both pass the same remaining budget.
create function public.reserve_tutor_turn(
  p_user uuid,
  p_model text,
  p_estimate_micro bigint,
  p_daily_turns integer,
  p_monthly_cap_micro bigint
)
returns table (event_id uuid, outcome text, turns_used integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_turns integer;
  v_month bigint;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(770001);

  select count(*)::integer into v_turns
  from public.usage_events u
  where u.user_id = p_user
    and u.status <> 'failed'
    and u.created_at >= date_trunc('day', now());

  if v_turns >= p_daily_turns then
    return query select null::uuid, 'daily_limit'::text, v_turns;
    return;
  end if;

  select coalesce(sum(u.cost_micro_eur), 0) into v_month
  from public.usage_events u
  where u.created_at >= date_trunc('month', now());

  if v_month + p_estimate_micro > p_monthly_cap_micro then
    return query select null::uuid, 'monthly_cap'::text, v_turns;
    return;
  end if;

  insert into public.usage_events (user_id, model, status, cost_micro_eur)
  values (p_user, p_model, 'reserved', p_estimate_micro)
  returning id into v_id;

  return query select v_id, 'ok'::text, v_turns + 1;
end;
$$;

create function public.settle_tutor_turn(
  p_event uuid,
  p_status text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_cost_micro bigint
)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.usage_events
  set status = p_status,
      input_tokens = p_input_tokens,
      output_tokens = p_output_tokens,
      cost_micro_eur = p_cost_micro
  where id = p_event and status = 'reserved';
$$;

revoke execute on function public.reserve_tutor_turn(uuid, text, bigint, integer, bigint)
  from public, anon, authenticated;
revoke execute on function public.settle_tutor_turn(uuid, text, integer, integer, bigint)
  from public, anon, authenticated;
grant execute on function public.reserve_tutor_turn(uuid, text, bigint, integer, bigint) to service_role;
grant execute on function public.settle_tutor_turn(uuid, text, integer, integer, bigint) to service_role;

-- Cohort-wide totals for staff. No per-student breakdown.
create function public.usage_summary_month()
returns table (turns bigint, cost_micro_eur bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid())
      and m.role in ('teacher', 'admin')
      and m.revoked_at is null
  ) then
    raise exception 'not authorised' using errcode = '42501';
  end if;
  return query
    select count(*) filter (where u.status <> 'failed'),
           coalesce(sum(u.cost_micro_eur), 0)::bigint
    from public.usage_events u
    where u.created_at >= date_trunc('month', now());
end;
$$;
revoke execute on function public.usage_summary_month() from public, anon;
grant execute on function public.usage_summary_month() to authenticated, service_role;

insert into public.cohorts (name) values ('Pilot');
