-- =========================================================
-- Cerrao · Esquema de base de datos para Supabase
-- Ejecutar UNA vez en: Supabase → SQL Editor → New query → Run
-- =========================================================

-- ---------- Perfiles (uno por usuario de Supabase Auth) ----------
create table if not exists public.perfiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  rol         text not null default 'vendedor' check (rol in ('admin', 'vendedor')),
  activo      boolean not null default false,
  data        jsonb not null default '{}'::jsonb,   -- nombre, cargo, config de su empresa, etc.
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- ---------- Datos de negocio (un registro JSON por fila) ----------
create table if not exists public.clientes (
  id          text primary key,
  owner_id    uuid not null references public.perfiles(id) on delete cascade,
  data        jsonb not null,
  actualizado timestamptz not null default now()
);
create table if not exists public.productos (
  id          text primary key,
  owner_id    uuid not null references public.perfiles(id) on delete cascade,
  data        jsonb not null,
  actualizado timestamptz not null default now()
);
create table if not exists public.cotizaciones (
  id          text primary key,
  owner_id    uuid not null references public.perfiles(id) on delete cascade,
  data        jsonb not null,
  actualizado timestamptz not null default now()
);

create index if not exists clientes_owner_idx     on public.clientes(owner_id);
create index if not exists productos_owner_idx    on public.productos(owner_id);
create index if not exists cotizaciones_owner_idx on public.cotizaciones(owner_id);

-- ---------- Funciones auxiliares ----------
-- ¿El usuario actual es un administrador activo?
create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin' and activo);
$$;

-- ¿El usuario actual está activo?
create or replace function public.es_activo()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and activo);
$$;

-- ¿Ya existe algún usuario? (para mostrar la pantalla de "crear administrador" sólo la primera vez)
create or replace function public.hay_usuarios()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles);
$$;
grant execute on function public.hay_usuarios() to anon, authenticated;

-- Al registrarse un usuario en Auth se crea su perfil.
-- El PRIMER usuario es administrador activo; los demás quedan INACTIVOS hasta que un admin los active.
-- (Así, aunque alguien se registre por su cuenta con la clave pública, no puede ver ni hacer nada.)
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
declare primero boolean;
begin
  perform pg_advisory_xact_lock(4242);
  select not exists (select 1 from perfiles) into primero;
  insert into perfiles (id, email, rol, activo, data)
  values (new.id, new.email,
          case when primero then 'admin' else 'vendedor' end,
          primero,
          coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.crear_perfil();

-- Un vendedor puede editar sus datos, pero NO su rol, estado ni email.
create or replace function public.proteger_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.es_admin() then
    new.rol := old.rol; new.activo := old.activo; new.email := old.email;
  end if;
  -- Nunca dejar el sistema sin un administrador activo
  if (old.rol = 'admin' and old.activo) and not (new.rol = 'admin' and new.activo) then
    if (select count(*) from perfiles where rol = 'admin' and activo and id <> old.id) = 0 then
      raise exception 'Debe quedar al menos un administrador activo';
    end if;
  end if;
  new.actualizado := now();
  return new;
end $$;

drop trigger if exists proteger_perfil on public.perfiles;
create trigger proteger_perfil before update on public.perfiles
  for each row execute function public.proteger_perfil();

-- Fecha de actualización automática
create or replace function public.tocar_actualizado()
returns trigger language plpgsql as $$
begin new.actualizado := now(); return new; end $$;

drop trigger if exists tocar on public.clientes;
drop trigger if exists tocar on public.productos;
drop trigger if exists tocar on public.cotizaciones;
create trigger tocar before update on public.clientes     for each row execute function public.tocar_actualizado();
create trigger tocar before update on public.productos    for each row execute function public.tocar_actualizado();
create trigger tocar before update on public.cotizaciones for each row execute function public.tocar_actualizado();

-- ---------- Permisos de tabla ----------
-- Los proyectos nuevos de Supabase no otorgan permisos automáticamente.
-- Sólo los usuarios con sesión (authenticated) pueden tocar las tablas; las reglas RLS de abajo deciden QUÉ filas.
grant usage on schema public to anon, authenticated;
revoke all on public.perfiles, public.clientes, public.productos, public.cotizaciones from anon;
grant select, update, delete         on public.perfiles     to authenticated;
grant select, insert, update, delete on public.clientes     to authenticated;
grant select, insert, update, delete on public.productos    to authenticated;
grant select, insert, update, delete on public.cotizaciones to authenticated;
grant execute on function public.es_admin(), public.es_activo() to authenticated;

-- ---------- Seguridad a nivel de fila (RLS) ----------
alter table public.perfiles     enable row level security;
alter table public.clientes     enable row level security;
alter table public.productos    enable row level security;
alter table public.cotizaciones enable row level security;

-- Perfiles: cada uno ve el suyo; el admin ve y edita todos.
drop policy if exists perfiles_select on public.perfiles;
drop policy if exists perfiles_update on public.perfiles;
drop policy if exists perfiles_delete on public.perfiles;
create policy perfiles_select on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_admin());
create policy perfiles_update on public.perfiles for update to authenticated
  using (id = auth.uid() or public.es_admin())
  with check (id = auth.uid() or public.es_admin());
create policy perfiles_delete on public.perfiles for delete to authenticated
  using (public.es_admin() and id <> auth.uid());

-- Clientes / productos / cotizaciones: el dueño activo ve y edita lo suyo; el admin, todo.
do $$
declare t text;
begin
  foreach t in array array['clientes', 'productos', 'cotizaciones'] loop
    execute format('drop policy if exists %1$s_all on public.%1$s', t);
    execute format($p$
      create policy %1$s_all on public.%1$s for all to authenticated
        using (public.es_admin() or (owner_id = auth.uid() and public.es_activo()))
        with check (public.es_admin() or (owner_id = auth.uid() and public.es_activo()))
    $p$, t);
  end loop;
end $$;
