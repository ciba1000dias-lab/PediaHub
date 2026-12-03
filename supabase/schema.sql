-- PEDIATRÍA HPJRM v7.0 · Supabase Free
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'guardia' check (role in ('jefe','guardia','admin')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.areas (
  id uuid primary key default gen_random_uuid(), code text unique not null, name text not null,
  physical_spaces integer not null default 0, operational_spaces integer not null default 0,
  active boolean not null default true, sort_order integer not null default 0
);
create table if not exists public.beds (
  id uuid primary key default gen_random_uuid(), area_id uuid not null references public.areas(id),
  code text unique not null, label text not null,
  kind text not null default 'bed' check (kind in ('bed','crib','emergency')),
  status text not null default 'free' check (status in ('free','occupied','reserved','isolation','closed')),
  active boolean not null default true, updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(), hc text not null, age_text text,
  diagnosis text, note text, created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);
create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.patients(id),
  bed_id uuid not null references public.beds(id),
  status text not null default 'active' check (status in ('active','discharged','transferred')),
  admitted_at timestamptz not null default now(), discharged_at timestamptz,
  created_by uuid not null references auth.users(id)
);
create table if not exists public.guard_shifts (
  id uuid primary key default gen_random_uuid(), shift_date date not null, team text,
  members jsonb not null default '[]'::jsonb, notes text,
  created_at timestamptz not null default now(), created_by uuid references auth.users(id)
);
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(), name text not null, family text,
  available boolean not null default true, quantity_text text,
  updated_at timestamptz not null default now(), updated_by uuid references auth.users(id)
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), type text not null default 'general',
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  title text not null, description text,
  status text not null default 'open' check (status in ('open','in_progress','closed')),
  created_at timestamptz not null default now(), created_by uuid not null references auth.users(id),
  closed_at timestamptz, closed_by uuid references auth.users(id)
);
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(), message text,
  priority text not null default 'normal' check (priority in ('normal','high','critical')),
  status text not null default 'pending' check (status in ('pending','acknowledged','resolved')),
  created_at timestamptz not null default now(), created_by uuid not null references auth.users(id),
  resolved_at timestamptz, resolved_by uuid references auth.users(id)
);
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key, actor_id uuid references auth.users(id),
  action text not null, entity text not null, entity_id text,
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.census_daily (
  id uuid primary key default gen_random_uuid(), census_date date unique not null,
  occupied integer not null default 0, operational integer not null default 94,
  admissions integer not null default 0, discharges integer not null default 0,
  transfers integer not null default 0, created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create index if not exists beds_area_status_idx on public.beds(area_id,status);
create index if not exists encounters_status_idx on public.encounters(status);
create index if not exists events_status_priority_idx on public.events(status,priority);
create index if not exists audit_created_at_idx on public.audit_logs(created_at desc);

alter table public.profiles enable row level security;
alter table public.areas enable row level security;
alter table public.beds enable row level security;
alter table public.patients enable row level security;
alter table public.encounters enable row level security;
alter table public.guard_shifts enable row level security;
alter table public.medications enable row level security;
alter table public.events enable row level security;
alter table public.support_requests enable row level security;
alter table public.audit_logs enable row level security;
alter table public.census_daily enable row level security;

create or replace function public.my_role()
returns text language sql stable security definer set search_path=public as $$
  select role from public.profiles where id=auth.uid() and active=true limit 1;
$$;

create policy profiles_self_read on public.profiles for select to authenticated
  using (id=auth.uid() or public.my_role() in ('jefe','admin'));
create policy areas_read on public.areas for select to authenticated using (true);
create policy beds_read on public.beds for select to authenticated using (true);
create policy beds_write on public.beds for update to authenticated
  using (public.my_role() in ('jefe','admin','guardia'))
  with check (public.my_role() in ('jefe','admin','guardia'));
create policy patients_read on public.patients for select to authenticated
  using (public.my_role() in ('jefe','admin','guardia'));
create policy patients_insert on public.patients for insert to authenticated
  with check (created_by=auth.uid());
create policy encounters_read on public.encounters for select to authenticated using (true);
create policy encounters_write on public.encounters for all to authenticated
  using (public.my_role() in ('jefe','admin','guardia'))
  with check (created_by=auth.uid());
create policy shifts_read on public.guard_shifts for select to authenticated using (true);
create policy shifts_write on public.guard_shifts for all to authenticated
  using (public.my_role() in ('jefe','admin'))
  with check (public.my_role() in ('jefe','admin'));
create policy meds_read on public.medications for select to authenticated using (true);
create policy meds_write on public.medications for update to authenticated
  using (public.my_role() in ('jefe','admin','guardia'))
  with check (public.my_role() in ('jefe','admin','guardia'));
create policy events_read on public.events for select to authenticated using (true);
create policy events_insert on public.events for insert to authenticated with check (created_by=auth.uid());
create policy events_update on public.events for update to authenticated
  using (public.my_role() in ('jefe','admin') or created_by=auth.uid());
create policy support_read on public.support_requests for select to authenticated
  using (public.my_role() in ('jefe','admin') or created_by=auth.uid());
create policy support_insert on public.support_requests for insert to authenticated with check (created_by=auth.uid());
create policy support_update on public.support_requests for update to authenticated
  using (public.my_role() in ('jefe','admin'));
create policy audit_read on public.audit_logs for select to authenticated using (public.my_role() in ('jefe','admin'));
create policy audit_insert on public.audit_logs for insert to authenticated with check (actor_id=auth.uid());
create policy census_read on public.census_daily for select to authenticated using (true);
create policy census_write on public.census_daily for all to authenticated
  using (public.my_role() in ('jefe','admin','guardia'))
  with check (public.my_role() in ('jefe','admin','guardia'));

alter publication supabase_realtime add table public.beds;
alter publication supabase_realtime add table public.encounters;
alter publication supabase_realtime add table public.events;
alter publication supabase_realtime add table public.support_requests;
alter publication supabase_realtime add table public.medications;


-- Perfil automático al crear un usuario. Por seguridad, todo usuario nuevo entra como guardia.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,full_name,role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email,''),'@',1), 'Usuario HPJRM'),
    'guardia'
  )
  on conflict(id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create policy profiles_update_admin on public.profiles for update to authenticated
  using (public.my_role() in ('jefe','admin'))
  with check (public.my_role() in ('jefe','admin'));


-- Integridad: una cama solo puede tener un ingreso activo a la vez.
create unique index if not exists encounters_one_active_bed
on public.encounters(bed_id) where status='active';

-- Integridad: un paciente no puede tener dos ingresos activos.
create unique index if not exists encounters_one_active_patient
on public.encounters(patient_id) where status='active';

-- Auditoría automática de cambios de cama.
create or replace function public.audit_bed_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if old.status is distinct from new.status then
    insert into public.audit_logs(actor_id,action,entity,entity_id,details)
    values(coalesce(new.updated_by,auth.uid()),'bed_status_change','bed',new.id::text,
           jsonb_build_object('from',old.status,'to',new.status,'code',new.code));
  end if;
  return new;
end;
$$;
drop trigger if exists beds_audit_change on public.beds;
create trigger beds_audit_change after update on public.beds
for each row execute procedure public.audit_bed_change();


-- Lectura y actualización controlada de medicamentos.
-- La guardia puede informar disponibilidad; solo jefe/admin puede modificar catálogo.
create policy medications_insert_admin on public.medications for insert to authenticated
  with check (public.my_role() in ('jefe','admin'));
create policy medications_delete_admin on public.medications for delete to authenticated
  using (public.my_role() in ('jefe','admin'));

-- Cerrar solicitudes: jefe/admin, o el propio solicitante cuando corresponda.
create policy support_self_update on public.support_requests for update to authenticated
  using (created_by=auth.uid())
  with check (created_by=auth.uid());

-- El catálogo de áreas/camas no se modifica desde la app de guardia.
create policy areas_write_admin on public.areas for all to authenticated
  using (public.my_role() in ('jefe','admin'))
  with check (public.my_role() in ('jefe','admin'));

-- Registro de auditoría de cambios de medicamentos.
create or replace function public.audit_medication_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if old.available is distinct from new.available or old.quantity_text is distinct from new.quantity_text then
    insert into public.audit_logs(actor_id,action,entity,entity_id,details)
    values(coalesce(new.updated_by,auth.uid()),'medication_update','medication',new.id::text,
      jsonb_build_object('available',new.available,'quantity_text',new.quantity_text,'name',new.name));
  end if;
  return new;
end;
$$;
drop trigger if exists medications_audit_change on public.medications;
create trigger medications_audit_change after update on public.medications
for each row execute procedure public.audit_medication_change();


-- Actualización de perfiles: cada usuario solo puede modificar su propio
-- nombre/datos básicos; cambio de rol reservado a jefe/admin.
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id=auth.uid())
  with check (id=auth.uid());

-- El rol no puede ser alterado por un usuario sobre sí mismo.
create or replace function public.prevent_role_escalation()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.role is distinct from old.role and public.my_role() not in ('jefe','admin') then
    raise exception 'role_change_forbidden';
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_role_guard on public.profiles;
create trigger profiles_role_guard before update on public.profiles
for each row execute procedure public.prevent_role_escalation();

-- El jefe/admin puede modificar roles; la guardia no.
drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles for update to authenticated
  using (public.my_role() in ('jefe','admin'))
  with check (public.my_role() in ('jefe','admin'));


create table if not exists public.alert_destinations (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email','whatsapp')),
  destination text not null,
  label text,
  enabled boolean not null default true,
  levels text[] not null default array['collapse','crisis']::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);
alter table public.alert_destinations enable row level security;
create policy alert_destinations_select_jefe on public.alert_destinations for select to authenticated using (public.my_role() in ('jefe','admin'));
create policy alert_destinations_insert_jefe on public.alert_destinations for insert to authenticated with check (public.my_role() in ('jefe','admin'));
create policy alert_destinations_update_jefe on public.alert_destinations for update to authenticated using (public.my_role() in ('jefe','admin')) with check (public.my_role() in ('jefe','admin'));
create policy alert_destinations_delete_jefe on public.alert_destinations for delete to authenticated using (public.my_role() in ('jefe','admin'));

create table if not exists public.alert_events (
  id uuid primary key default gen_random_uuid(),
  area_id uuid references public.areas(id),
  level text not null check (level in ('watch','collapse','crisis')),
  message text not null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.alert_events enable row level security;
create policy alert_events_select_jefe on public.alert_events for select to authenticated using (public.my_role() in ('jefe','admin'));
