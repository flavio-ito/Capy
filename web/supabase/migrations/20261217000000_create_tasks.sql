create schema if not exists private;

create table private.life_os_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users (id) on delete cascade
);

revoke all on private.life_os_owner from public, anon, authenticated;
grant usage on schema private to authenticated;

create function private.is_life_os_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.life_os_owner
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_life_os_owner() from public, anon, authenticated;
grant execute on function private.is_life_os_owner() to authenticated;

create table public.tasks (
  id uuid primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (title ~ '[^[:space:]]' and title !~ '^[[:space:]]|[[:space:]]$'),
  description text,
  planned_date date,
  starts_at timestamptz,
  ends_at timestamptz,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_planning_check check (
    (starts_at is null and ends_at is null)
    or (
      planned_date is not null and starts_at is not null and ends_at is not null
      and ends_at > starts_at
      and (starts_at at time zone 'America/Sao_Paulo')::date = planned_date
      and (ends_at at time zone 'America/Sao_Paulo')::date = planned_date
    )
  )
);

create index tasks_owner_planned_date_idx on public.tasks (owner_id, planned_date);
create index tasks_owner_due_date_idx on public.tasks (owner_id, due_date);
create index tasks_owner_created_at_idx on public.tasks (owner_id, created_at desc, id desc);

create function private.set_task_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function private.set_task_updated_at();

alter table public.tasks enable row level security;

revoke all on public.tasks from public, anon, authenticated;
grant select, delete on public.tasks to authenticated;
grant insert (id, owner_id, title, description, planned_date, starts_at, ends_at, due_date)
  on public.tasks to authenticated;
grant update (title, description, planned_date, starts_at, ends_at, due_date, completed_at)
  on public.tasks to authenticated;

create policy tasks_owner_access on public.tasks
for all to authenticated
using (owner_id = (select auth.uid()) and (select private.is_life_os_owner()))
with check (owner_id = (select auth.uid()) and (select private.is_life_os_owner()));
