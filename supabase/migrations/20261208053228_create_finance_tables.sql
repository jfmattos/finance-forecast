-- Everything a person keeps in the Finance App: entries, the Daily cost list, tags, savings
-- goals and settings. Every row belongs to one user, and Row Level Security makes sure each
-- user can only ever see and change their own rows.
--
-- Sync is last-write-wins per row. Rows are never hard-deleted by the app: a deletion sets
-- deleted_at, so other devices learn about it by downloading the row.
--
-- The value checks stop abuse, not normal use: the publishable key ships inside the app, so
-- anyone can call the API directly and skip the app's own validation.

-- ---------------------------------------------------------------------------
-- updated_at, set by the server
-- ---------------------------------------------------------------------------

-- Sync downloads "everything changed since my last pull", so the timestamp must come from the
-- server's clock, never from a phone whose clock may be wrong.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- entries
-- ---------------------------------------------------------------------------

create table public.entries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Generated on the device, so an entry created offline already has its id
  id text not null check (char_length(id) between 1 and 64),
  type text not null check (type in ('income', 'expense', 'daily', 'savings', 'card')),
  -- Integer cents, always positive: the type decides whether it adds or subtracts
  amount bigint not null check (amount > 0 and amount <= 100000000000000),
  description text not null default '' check (char_length(description) <= 200),
  date date not null,
  -- Tag names; no nulls inside the array
  tags text[] not null default '{}' check (
    cardinality(tags) <= 50 and array_position(tags, null) is null
  ),
  -- Shared by the entries one monthly repeat created
  series_id text check (char_length(series_id) <= 64),
  -- When the entry was made on the device; orders the entries of one day, and the earliest
  -- entry is the starting balance
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  primary key (user_id, id)
);

-- Sync reads "this user's rows changed after X"
create index entries_user_id_updated_at_idx on public.entries (user_id, updated_at);

create trigger entries_set_updated_at
  before insert or update on public.entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- expected_expenses: the Daily cost list
-- ---------------------------------------------------------------------------

create table public.expected_expenses (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 100),
  amount bigint not null check (amount > 0 and amount <= 100000000000000),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  primary key (user_id, id)
);

create index expected_expenses_user_id_updated_at_idx on public.expected_expenses (user_id, updated_at);

create trigger expected_expenses_set_updated_at
  before insert or update on public.expected_expenses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- tags: the names the person created; a rename deletes the old name and adds the new one
-- ---------------------------------------------------------------------------

create table public.tags (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- Keeps the order the tags were added in
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  primary key (user_id, name)
);

create index tags_user_id_updated_at_idx on public.tags (user_id, updated_at);

create trigger tags_set_updated_at
  before insert or update on public.tags
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- savings_goals: one goal per year, so goals set on different devices don't overwrite each other
-- ---------------------------------------------------------------------------

create table public.savings_goals (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year integer not null check (year between 1900 and 3000),
  -- 0 means no goal, and is kept so other devices learn the goal was cleared
  amount bigint not null check (amount >= 0 and amount <= 100000000000000),
  updated_at timestamptz not null default now(),

  primary key (user_id, year)
);

create index savings_goals_user_id_updated_at_idx on public.savings_goals (user_id, updated_at);

create trigger savings_goals_set_updated_at
  before insert or update on public.savings_goals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- settings: one row per user
-- ---------------------------------------------------------------------------

create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- ISO 4217 code, e.g. BRL
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  -- Where each balance range starts, in cents, from the top range down
  limits bigint[] not null check (
    cardinality(limits) = 4
    and array_position(limits, null) is null
    and limits[1] > limits[2] and limits[2] > limits[3] and limits[3] > limits[4]
  ),
  appearance text not null check (appearance in ('auto', 'light', 'dark')),
  updated_at timestamptz not null default now()
);

create trigger settings_set_updated_at
  before insert or update on public.settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------

-- Least privilege: signed-out visitors (anon) get nothing, and signed-in users can read,
-- create and change rows but never hard-delete them. Rows are only removed when the account
-- itself is deleted, through the cascades above.
revoke all on public.entries, public.expected_expenses, public.tags, public.savings_goals, public.settings
  from anon, authenticated;
grant select, insert, update on public.entries, public.expected_expenses, public.tags, public.savings_goals, public.settings
  to authenticated;

alter table public.entries enable row level security;
alter table public.expected_expenses enable row level security;
alter table public.tags enable row level security;
alter table public.savings_goals enable row level security;
alter table public.settings enable row level security;

-- (select auth.uid()) instead of auth.uid(): Postgres evaluates it once per query instead of
-- once per row, which Supabase recommends for performance.
do $$
declare
  t text;
begin
  foreach t in array array['entries', 'expected_expenses', 'tags', 'savings_goals', 'settings'] loop
    execute format(
      'create policy "Users can read their own rows" on public.%I for select to authenticated
         using ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Users can create their own rows" on public.%I for insert to authenticated
         with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Users can update their own rows" on public.%I for update to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;
