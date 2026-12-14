create table if not exists public.mosaaledeh_personnel (
  code text primary key,
  name text not null,
  role text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mosaaledeh_advances (
  id text primary key,
  personnel_code text not null references public.mosaaledeh_personnel(code) on update cascade on delete restrict,
  total bigint not null check (total > 0),
  note text not null default '',
  date_j text not null,
  installments jsonb not null default '[]'::jsonb check (jsonb_typeof(installments) = 'array'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mosaaledeh_advances_personnel_code_idx
  on public.mosaaledeh_advances(personnel_code);
create index if not exists mosaaledeh_advances_created_by_idx
  on public.mosaaledeh_advances(created_by);

alter table public.mosaaledeh_personnel enable row level security;
alter table public.mosaaledeh_advances enable row level security;

drop policy if exists "allowed users read mosaaledeh personnel" on public.mosaaledeh_personnel;
create policy "allowed users read mosaaledeh personnel"
  on public.mosaaledeh_personnel for select to authenticated
  using (private.is_allowed());

drop policy if exists "admins manage mosaaledeh personnel" on public.mosaaledeh_personnel;
create policy "admins manage mosaaledeh personnel"
  on public.mosaaledeh_personnel for all to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists "allowed users read mosaaledeh advances" on public.mosaaledeh_advances;
create policy "allowed users read mosaaledeh advances"
  on public.mosaaledeh_advances for select to authenticated
  using (private.is_allowed());

drop policy if exists "allowed users insert own mosaaledeh advances" on public.mosaaledeh_advances;
create policy "allowed users insert own mosaaledeh advances"
  on public.mosaaledeh_advances for insert to authenticated
  with check (private.is_allowed() and created_by = (select auth.uid()));

drop policy if exists "users update own mosaaledeh advances and admins update all" on public.mosaaledeh_advances;
create policy "users update own mosaaledeh advances and admins update all"
  on public.mosaaledeh_advances for update to authenticated
  using (private.is_allowed() and (private.is_admin() or created_by = (select auth.uid())))
  with check (private.is_allowed() and (private.is_admin() or created_by = (select auth.uid())));

drop policy if exists "users delete own mosaaledeh advances and admins delete all" on public.mosaaledeh_advances;
create policy "users delete own mosaaledeh advances and admins delete all"
  on public.mosaaledeh_advances for delete to authenticated
  using (private.is_allowed() and (private.is_admin() or created_by = (select auth.uid())));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'mosaaledeh_personnel'
  ) then
    alter publication supabase_realtime add table public.mosaaledeh_personnel;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'mosaaledeh_advances'
  ) then
    alter publication supabase_realtime add table public.mosaaledeh_advances;
  end if;
end $$;