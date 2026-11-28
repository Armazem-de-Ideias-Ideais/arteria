-- Artéria: esquema principal
-- Contas (profiles), páginas de artista e de espaço, eventos e interações do público.

create extension if not exists unaccent with schema extensions;

-- Utilitário: transforma "Noite de Choro na Praça" em "noite-de-choro-na-praca"
create or replace function public.slugify(txt text)
returns text language sql immutable set search_path = public, extensions as $$
  select trim(both '-' from regexp_replace(lower(extensions.unaccent(coalesce(txt, ''))), '[^a-z0-9]+', '-', 'g'));
$$;

-- ---------------------------------------------------------------- contas
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  role text not null default 'public' check (role in ('public', 'artist', 'venue')),
  lang text not null default 'pt' check (lang in ('pt', 'en')),
  notif_follow boolean not null default true,
  notif_remind boolean not null default true,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- artistas
create table public.artists (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  owner_id uuid references auth.users on delete set null,
  name text not null,
  kind text not null default '',
  kind_en text,
  bio text not null default '',
  bio_en text,
  city text not null default 'Santa Maria',
  state text not null default 'RS',
  categories text[] not null default '{}',
  avatar_url text,
  instagram text,
  followers_count int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.artists (owner_id);

-- ---------------------------------------------------------------- espaços
create table public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  owner_id uuid references auth.users on delete set null,
  name text not null,
  kind text not null default '',
  kind_en text,
  bio text not null default '',
  bio_en text,
  address text not null default '',
  neighborhood text not null default '',
  city text not null default 'Santa Maria',
  state text not null default 'RS',
  lat double precision,
  lng double precision,
  real_place boolean not null default false,
  instagram text,
  followers_count int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.venues (owner_id);
create index on public.venues (city);

-- ---------------------------------------------------------------- eventos
create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  created_by uuid references auth.users on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  title_en text,
  description text not null default '' check (char_length(description) <= 2000),
  description_en text,
  category text not null check (category in ('musica','teatro','visuais','danca','cinema','literatura','humor','festas')),
  venue_id uuid references public.venues on delete set null,
  -- local avulso, quando o evento não acontece num espaço cadastrado
  place_name text,
  place_address text,
  lat double precision,
  lng double precision,
  city text not null default 'Santa Maria',
  state text not null default 'RS',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  daily_until timestamptz, -- exposições: repete diariamente no mesmo horário até esta data
  price_kind text not null default 'free' check (price_kind in ('free','paid','contrib')),
  price numeric(10,2) not null default 0,
  ticket_url text,
  access text[] not null default '{}',
  cover_url text,
  going_count int not null default 0,
  saves_count int not null default 0,
  views int not null default 0,
  status text not null default 'published' check (status in ('published','canceled','hidden')),
  is_demo boolean not null default false,
  demo_day int, demo_time time, demo_dur int, demo_live boolean, demo_multi int,
  created_at timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index on public.events (starts_at);
create index on public.events (city, starts_at);
create index on public.events (venue_id);
create index on public.events (created_by);

create table public.event_artists (
  event_id uuid references public.events on delete cascade,
  artist_id uuid references public.artists on delete cascade,
  primary key (event_id, artist_id)
);
create index on public.event_artists (artist_id);

-- ---------------------------------------------------------------- interações
create table public.going (
  user_id uuid references auth.users on delete cascade default auth.uid(),
  event_id uuid references public.events on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create table public.saves (
  user_id uuid references auth.users on delete cascade default auth.uid(),
  event_id uuid references public.events on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create table public.follows (
  user_id uuid references auth.users on delete cascade default auth.uid(),
  target_type text not null check (target_type in ('artist','venue')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);
create index on public.going (event_id);
create index on public.saves (event_id);

create table public.event_views_daily (
  event_id uuid references public.events on delete cascade,
  day date not null,
  views int not null default 0,
  primary key (event_id, day)
);

-- ---------------------------------------------------------------- slugs
create or replace function public.events_set_slug() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.slug is null or new.slug = '' then
    new.slug := left(public.slugify(new.title), 60) || '-' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  return new;
end $$;
create trigger events_slug before insert on public.events
  for each row execute function public.events_set_slug();

create or replace function public.unique_slug(base text, tbl regclass) returns text
language plpgsql set search_path = public as $$
declare s text := left(coalesce(nullif(public.slugify(base), ''), 'perfil'), 50); candidate text := s; n int := 1; found boolean;
begin
  loop
    execute format('select exists(select 1 from %s where slug = $1)', tbl) into found using candidate;
    exit when not found;
    n := n + 1; candidate := s || '-' || n;
  end loop;
  return candidate;
end $$;

-- ---------------------------------------------------------------- novo usuário
-- Ao criar conta: cria o perfil e, para artista ou espaço, a página pública.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'public');
  n text := coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1));
  c text := coalesce(nullif(new.raw_user_meta_data->>'city', ''), 'Santa Maria');
  st text := coalesce(nullif(new.raw_user_meta_data->>'state', ''), 'RS');
begin
  if r not in ('public','artist','venue') then r := 'public'; end if;
  insert into public.profiles (id, name, role, lang)
    values (new.id, n, r, coalesce(nullif(new.raw_user_meta_data->>'lang', ''), 'pt'))
    on conflict (id) do nothing;
  if r = 'artist' then
    insert into public.artists (slug, owner_id, name, city, state)
      values (public.unique_slug(n, 'public.artists'), new.id, n, c, st);
  elsif r = 'venue' then
    insert into public.venues (slug, owner_id, name, city, state)
      values (public.unique_slug(n, 'public.venues'), new.id, n, c, st);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- contadores
create or replace function public.bump_event_counter() returns trigger
language plpgsql security definer set search_path = public as $$
declare col text := case when tg_table_name = 'going' then 'going_count' else 'saves_count' end;
begin
  if tg_op = 'INSERT' then
    execute format('update public.events set %I = %I + 1 where id = $1', col, col) using new.event_id;
  else
    execute format('update public.events set %I = greatest(%I - 1, 0) where id = $1', col, col) using old.event_id;
  end if;
  return null;
end $$;
create trigger going_count after insert or delete on public.going for each row execute function public.bump_event_counter();
create trigger saves_count after insert or delete on public.saves for each row execute function public.bump_event_counter();

create or replace function public.bump_followers() returns trigger
language plpgsql security definer set search_path = public as $$
declare rec record := coalesce(new, old); d int := case when tg_op = 'INSERT' then 1 else -1 end;
begin
  if rec.target_type = 'artist' then
    update public.artists set followers_count = greatest(followers_count + d, 0) where id = rec.target_id;
  else
    update public.venues set followers_count = greatest(followers_count + d, 0) where id = rec.target_id;
  end if;
  return null;
end $$;
create trigger follows_count after insert or delete on public.follows for each row execute function public.bump_followers();

-- Conta uma visualização (chamada pela página do evento)
create or replace function public.register_view(p_event uuid) returns void
language sql security definer set search_path = public as $$
  update public.events set views = views + 1 where id = p_event and status = 'published';
  insert into public.event_views_daily (event_id, day, views)
    select p_event, (now() at time zone 'America/Sao_Paulo')::date, 1
    where exists (select 1 from public.events where id = p_event)
  on conflict (event_id, day) do update set views = public.event_views_daily.views + 1;
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------- segurança (RLS)
alter table public.profiles enable row level security;
alter table public.artists enable row level security;
alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.event_artists enable row level security;
alter table public.going enable row level security;
alter table public.saves enable row level security;
alter table public.follows enable row level security;
alter table public.event_views_daily enable row level security;

create policy "perfil: ler o próprio" on public.profiles for select using (id = auth.uid());
create policy "perfil: editar o próprio" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid()));

create policy "artistas: todos leem" on public.artists for select using (true);
create policy "artistas: dono cria" on public.artists for insert with check (owner_id = auth.uid());
create policy "artistas: dono edita" on public.artists for update using (owner_id = auth.uid() or public.is_admin());
create policy "artistas: dono apaga" on public.artists for delete using (owner_id = auth.uid() or public.is_admin());

create policy "espaços: todos leem" on public.venues for select using (true);
create policy "espaços: dono cria" on public.venues for insert with check (owner_id = auth.uid());
create policy "espaços: dono edita" on public.venues for update using (owner_id = auth.uid() or public.is_admin());
create policy "espaços: dono apaga" on public.venues for delete using (owner_id = auth.uid() or public.is_admin());

create policy "eventos: públicos ou do autor" on public.events for select
  using (status <> 'hidden' or created_by = auth.uid() or public.is_admin());
create policy "eventos: artistas e espaços publicam" on public.events for insert
  with check (created_by = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('artist','venue')));
create policy "eventos: autor edita" on public.events for update using (created_by = auth.uid() or public.is_admin());
create policy "eventos: autor apaga" on public.events for delete using (created_by = auth.uid() or public.is_admin());

create policy "evento-artistas: todos leem" on public.event_artists for select using (true);
create policy "evento-artistas: autor do evento gerencia" on public.event_artists for all
  using (exists (select 1 from public.events e where e.id = event_id and e.created_by = auth.uid()))
  with check (exists (select 1 from public.events e where e.id = event_id and e.created_by = auth.uid()));

create policy "vou: o próprio" on public.going for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "salvos: o próprio" on public.saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "seguindo: o próprio" on public.follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "visualizações: autor do evento lê" on public.event_views_daily for select
  using (exists (select 1 from public.events e where e.id = event_id and (e.created_by = auth.uid() or public.is_admin())));

-- ---------------------------------------------------------------- capas (Storage)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "capas: todos veem" on storage.objects for select using (bucket_id = 'covers');
create policy "capas: logado envia na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "capas: dono apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);

grant execute on function public.register_view(uuid) to anon, authenticated;
