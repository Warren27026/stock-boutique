-- =====================================================================
--  Réserve — Gestion de stock boutique
--  Script d'initialisation Supabase (à exécuter dans SQL Editor)
--  Idempotent : peut être relancé sans casser l'existant
--  (relancez-le en entier après chaque mise à jour du projet).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Types énumérés
-- ---------------------------------------------------------------------
do $$ begin
  create type public.statut_article as enum (
    'En stock',
    'Réservé',
    'Vendu',
    'Retourné / Défectueux'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. Comptes, profils et membres autorisés
--    Tout le monde peut créer un compte (email, Google, Apple, téléphone).
--    Seuls les membres validés par un gérant voient la boutique.
--    Le tout premier compte créé devient gérant automatiquement.
-- ---------------------------------------------------------------------
create table if not exists public.membres (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'vendeuse' check (role in ('gerant', 'vendeuse')),
  created_at timestamptz not null default now()
);

create table if not exists public.profils (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text,
  telephone   text,
  nom         text,
  avatar_url  text,
  fournisseur text,
  created_at  timestamptz not null default now()
);

alter table public.membres enable row level security;
alter table public.profils enable row level security;

create or replace function public.est_membre()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.membres where user_id = auth.uid());
$$;

create or replace function public.est_gerant()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.membres where user_id = auth.uid() and role = 'gerant');
$$;

revoke all on function public.est_membre() from public;
revoke all on function public.est_gerant() from public;
grant execute on function public.est_membre() to authenticated;
grant execute on function public.est_gerant() to authenticated;

-- Création automatique du profil à l'inscription (toutes méthodes)
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profils (user_id, email, telephone, nom, avatar_url, fournisseur)
  values (
    new.id,
    new.email,
    nullif(new.phone, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'nom'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    coalesce(new.raw_app_meta_data->>'provider', 'email')
  )
  on conflict (user_id) do nothing;

  -- Premier compte de la boutique : gérant d'office
  if not exists (select 1 from public.membres) then
    insert into public.membres (user_id, role) values (new.id, 'gerant');
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.creer_profil();

-- Rattrapage : profils des comptes créés avant ce script
insert into public.profils (user_id, email, telephone, nom, fournisseur)
select u.id, u.email, nullif(u.phone, ''),
       coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'),
       coalesce(u.raw_app_meta_data->>'provider', 'email')
from auth.users u
on conflict (user_id) do nothing;

-- Boutique sans gérant : le plus ancien compte le devient
insert into public.membres (user_id, role)
select id, 'gerant' from auth.users
where not exists (select 1 from public.membres)
order by created_at
limit 1;

grant select, insert, update, delete on public.membres to authenticated;
grant select, update on public.profils to authenticated;

drop policy if exists "membres_lecture_soi" on public.membres;
drop policy if exists "membres_select" on public.membres;
drop policy if exists "membres_insert_gerant" on public.membres;
drop policy if exists "membres_update_gerant" on public.membres;
drop policy if exists "membres_delete_gerant" on public.membres;

create policy "membres_select" on public.membres
  for select to authenticated
  using (user_id = auth.uid() or public.est_gerant());
create policy "membres_insert_gerant" on public.membres
  for insert to authenticated
  with check (public.est_gerant());
create policy "membres_update_gerant" on public.membres
  for update to authenticated
  using (public.est_gerant() and user_id <> auth.uid())
  with check (public.est_gerant());
create policy "membres_delete_gerant" on public.membres
  for delete to authenticated
  using (public.est_gerant() and user_id <> auth.uid());

drop policy if exists "profils_select" on public.profils;
drop policy if exists "profils_update_soi" on public.profils;

create policy "profils_select" on public.profils
  for select to authenticated
  using (user_id = auth.uid() or public.est_gerant());
create policy "profils_update_soi" on public.profils
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 3. Catégories (modifiables depuis l'application)
--    couleur      : clé de palette (bleu, framboise, ocre, sauge, terre, prune, ardoise, olive)
--    type_taille  : vetement (XS…XXL), chaussure (pointures), unique (TU), libre
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  nom         text not null unique check (char_length(btrim(nom)) between 1 and 40),
  couleur     text not null default 'ardoise'
              check (couleur in ('bleu','framboise','ocre','sauge','terre','prune','ardoise','olive')),
  type_taille text not null default 'vetement'
              check (type_taille in ('vetement','chaussure','unique','libre')),
  ordre       integer not null default 100,
  created_at  timestamptz not null default now()
);

insert into public.categories (nom, couleur, type_taille, ordre) values
  ('Vêtement Homme',   'bleu',      'vetement',  10),
  ('Vêtement Femme',   'framboise', 'vetement',  20),
  ('Chaussures Homme', 'ocre',      'chaussure', 30),
  ('Chaussures Femme', 'ocre',      'chaussure', 40),
  ('Accessoires',      'sauge',     'unique',    50)
on conflict (nom) do nothing;

alter table public.categories enable row level security;
grant select, insert, update, delete on public.categories to authenticated;

drop policy if exists "categories_select" on public.categories;
drop policy if exists "categories_insert" on public.categories;
drop policy if exists "categories_update" on public.categories;
drop policy if exists "categories_delete" on public.categories;

create policy "categories_select" on public.categories
  for select to authenticated using (public.est_membre());
create policy "categories_insert" on public.categories
  for insert to authenticated with check (public.est_membre());
create policy "categories_update" on public.categories
  for update to authenticated using (public.est_gerant()) with check (public.est_gerant());
create policy "categories_delete" on public.categories
  for delete to authenticated using (public.est_gerant());

-- ---------------------------------------------------------------------
-- 3 bis. Table articles
-- ---------------------------------------------------------------------
create table if not exists public.articles (
  id              uuid primary key default gen_random_uuid(),
  nom             text not null check (char_length(btrim(nom)) > 0),
  categorie       text not null,
  taille          text,
  couleur         text,
  prix_achat      numeric(14,2) check (prix_achat is null or prix_achat >= 0),
  prix_affiche    numeric(14,2) not null check (prix_affiche >= 0),
  prix_vendu_reel numeric(14,2) check (prix_vendu_reel is null or prix_vendu_reel >= 0),
  statut          public.statut_article not null default 'En stock',
  photo_url       text,
  quantite        integer not null default 1 check (quantite >= 0),
  notes           text,
  created_by      uuid default auth.uid() references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  sold_at         timestamptz,
  reserved_at     timestamptz
);

alter table public.articles add column if not exists reserved_at timestamptz;
alter table public.articles add column if not exists reservation_nom text;
alter table public.articles add column if not exists reservation_telephone text;
alter table public.articles add column if not exists reservation_echeance date;

comment on column public.articles.prix_vendu_reel is
  'Prix unitaire réellement encaissé. CA d''une ligne = prix_vendu_reel * quantite.';

create index if not exists articles_statut_idx     on public.articles (statut);
create index if not exists articles_categorie_idx  on public.articles (categorie);
create index if not exists articles_created_at_idx on public.articles (created_at desc);
create index if not exists articles_sold_at_idx    on public.articles (sold_at desc) where sold_at is not null;

-- Migration : ancienne colonne enum -> texte lié à la table categories
do $$ begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'articles'
      and column_name = 'categorie' and udt_name = 'categorie_article'
  ) then
    alter table public.articles alter column categorie type text using categorie::text;
  end if;
end $$;
drop type if exists public.categorie_article;

-- Montants en franc CFA : plus de chiffres avant la virgule
alter table public.articles
  alter column prix_achat      type numeric(14,2),
  alter column prix_affiche    type numeric(14,2),
  alter column prix_vendu_reel type numeric(14,2);

insert into public.categories (nom)
select distinct categorie from public.articles
on conflict (nom) do nothing;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'articles_categorie_fkey') then
    alter table public.articles
      add constraint articles_categorie_fkey foreign key (categorie)
      references public.categories (nom) on update cascade on delete restrict;
  end if;
end $$;

-- Cohérence statut / vente : un article non vendu n'a ni prix réel ni date de vente
create or replace function public.articles_normaliser_vente()
returns trigger
language plpgsql
as $$
begin
  -- date de réservation (pour savoir depuis quand un article est mis de côté)
  if new.statut = 'Réservé' then
    if tg_op = 'INSERT' then
      new.reserved_at := coalesce(new.reserved_at, now());
    elsif old.statut is distinct from 'Réservé' then
      new.reserved_at := coalesce(new.reserved_at, now());
    end if;
  else
    new.reserved_at := null;
    new.reservation_nom := null;
    new.reservation_telephone := null;
    new.reservation_echeance := null;
  end if;

  if new.statut = 'Vendu' then
    if new.sold_at is null then new.sold_at := now(); end if;
    if new.prix_vendu_reel is null then new.prix_vendu_reel := new.prix_affiche; end if;
  else
    new.sold_at := null;
    new.prix_vendu_reel := null;
  end if;
  return new;
end;
$$;

drop trigger if exists articles_normaliser_vente on public.articles;
create trigger articles_normaliser_vente
  before insert or update on public.articles
  for each row execute function public.articles_normaliser_vente();

-- ---------------------------------------------------------------------
-- 4. Vente atomique (gère les quantités > 1)
--    - quantité vendue = quantité en stock : la ligne passe en "Vendu"
--    - sinon : la ligne en stock est décrémentée et une ligne "Vendu"
--      est créée avec la quantité vendue
-- ---------------------------------------------------------------------
create or replace function public.vendre_article(
  p_article_id    uuid,
  p_prix_unitaire numeric,
  p_quantite      integer default 1
)
returns public.articles
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_article public.articles;
  v_vendu   public.articles;
begin
  if p_prix_unitaire is null or p_prix_unitaire < 0 then
    raise exception 'Prix de vente invalide';
  end if;
  if p_quantite is null or p_quantite < 1 then
    raise exception 'Quantité invalide';
  end if;

  select * into v_article from public.articles where id = p_article_id for update;
  if not found then
    raise exception 'Article introuvable';
  end if;
  if v_article.statut = 'Vendu' then
    raise exception 'Cet article est déjà vendu';
  end if;
  if p_quantite > v_article.quantite then
    raise exception 'Stock insuffisant : % disponible(s)', v_article.quantite;
  end if;

  if p_quantite = v_article.quantite then
    update public.articles
       set statut = 'Vendu',
           prix_vendu_reel = p_prix_unitaire,
           sold_at = now()
     where id = p_article_id
     returning * into v_vendu;
  else
    update public.articles
       set quantite = quantite - p_quantite
     where id = p_article_id;

    insert into public.articles (
      nom, categorie, taille, couleur, prix_achat, prix_affiche,
      prix_vendu_reel, statut, photo_url, quantite, notes, sold_at
    ) values (
      v_article.nom, v_article.categorie, v_article.taille, v_article.couleur,
      v_article.prix_achat, v_article.prix_affiche,
      p_prix_unitaire, 'Vendu', v_article.photo_url, p_quantite, v_article.notes, now()
    )
    returning * into v_vendu;
  end if;

  return v_vendu;
end;
$$;

revoke all on function public.vendre_article(uuid, numeric, integer) from public;
grant execute on function public.vendre_article(uuid, numeric, integer) to authenticated;

-- ---------------------------------------------------------------------
-- 5. RLS articles : réservé aux membres de la boutique
-- ---------------------------------------------------------------------
alter table public.articles enable row level security;

revoke all on public.articles from anon;
grant select, insert, update, delete on public.articles to authenticated;

drop policy if exists "articles_select" on public.articles;
drop policy if exists "articles_insert" on public.articles;
drop policy if exists "articles_update" on public.articles;
drop policy if exists "articles_delete" on public.articles;

create policy "articles_select" on public.articles
  for select to authenticated using (public.est_membre());
create policy "articles_insert" on public.articles
  for insert to authenticated with check (public.est_membre());
create policy "articles_update" on public.articles
  for update to authenticated using (public.est_membre()) with check (public.est_membre());
create policy "articles_delete" on public.articles
  for delete to authenticated using (public.est_membre());

-- Journal immuable côté application : les modifications passent par un trigger.
create table if not exists public.journal_articles (
  id bigint generated always as identity primary key,
  article_id uuid not null,
  article_nom text not null,
  action text not null,
  acteur_id uuid,
  acteur text,
  avant jsonb,
  apres jsonb,
  created_at timestamptz not null default now()
);
alter table public.journal_articles enable row level security;
revoke all on public.journal_articles from anon, authenticated;
grant select on public.journal_articles to authenticated;
drop policy if exists "journal_lecture_gerant" on public.journal_articles;
create policy "journal_lecture_gerant" on public.journal_articles for select to authenticated using (public.est_gerant());

create or replace function public.journaliser_article()
returns trigger language plpgsql security definer set search_path = public, auth as $$
declare v_actor text;
begin
  if tg_op = 'UPDATE' and to_jsonb(old) = to_jsonb(new) then return new; end if;
  select coalesce(nullif(p.nom, ''), p.email, u.email, auth.uid()::text)
    into v_actor from auth.users u left join public.profils p on p.user_id = u.id where u.id = auth.uid();
  insert into public.journal_articles (article_id, article_nom, action, acteur_id, acteur, avant, apres)
  values (case when tg_op = 'DELETE' then old.id else new.id end,
    case when tg_op = 'DELETE' then old.nom else new.nom end, tg_op, auth.uid(), v_actor,
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return null;
end $$;
revoke all on function public.journaliser_article() from public;
drop trigger if exists articles_journal on public.articles;
create trigger articles_journal after insert or update or delete on public.articles
  for each row execute function public.journaliser_article();

-- Restauration atomique, additive par défaut ; le remplacement est explicite.
create or replace function public.restaurer_sauvegarde(p_categories jsonb, p_articles jsonb, p_remplacer boolean default false)
returns integer language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if not public.est_gerant() then raise exception 'Réservé aux gérants'; end if;
  if jsonb_typeof(p_categories) is distinct from 'array' or jsonb_typeof(p_articles) is distinct from 'array' then
    raise exception 'Sauvegarde invalide';
  end if;
  insert into public.categories (nom, couleur, type_taille, ordre)
    select nom, couleur, type_taille, ordre
    from jsonb_to_recordset(p_categories) as c(nom text, couleur text, type_taille text, ordre integer)
    on conflict (nom) do nothing;
  insert into public.articles (id, nom, categorie, taille, couleur, prix_achat, prix_affiche, prix_vendu_reel,
    statut, photo_url, quantite, notes, created_at, sold_at, reserved_at, reservation_nom, reservation_telephone, reservation_echeance)
    select id, nom, categorie, taille, couleur, prix_achat, prix_affiche, prix_vendu_reel,
      statut::public.statut_article, photo_url, quantite, notes, created_at, sold_at, reserved_at, reservation_nom, reservation_telephone, reservation_echeance
    from jsonb_to_recordset(p_articles) as a(id uuid, nom text, categorie text, taille text, couleur text,
      prix_achat numeric, prix_affiche numeric, prix_vendu_reel numeric, statut text, photo_url text, quantite integer,
      notes text, created_at timestamptz, sold_at timestamptz, reserved_at timestamptz,
      reservation_nom text, reservation_telephone text, reservation_echeance date)
    on conflict (id) do update set
      nom = excluded.nom, categorie = excluded.categorie, taille = excluded.taille, couleur = excluded.couleur,
      prix_achat = excluded.prix_achat, prix_affiche = excluded.prix_affiche, prix_vendu_reel = excluded.prix_vendu_reel,
      statut = excluded.statut, photo_url = excluded.photo_url, quantite = excluded.quantite, notes = excluded.notes,
      created_at = excluded.created_at, sold_at = excluded.sold_at, reserved_at = excluded.reserved_at,
      reservation_nom = excluded.reservation_nom, reservation_telephone = excluded.reservation_telephone,
      reservation_echeance = excluded.reservation_echeance
    where p_remplacer;
  get diagnostics v_count = row_count;
  return v_count;
end $$;
revoke all on function public.restaurer_sauvegarde(jsonb, jsonb, boolean) from public;
grant execute on function public.restaurer_sauvegarde(jsonb, jsonb, boolean) to authenticated;

-- Temps réel (mise à jour instantanée entre téléphone et comptoir)
do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'articles'
  ) then
    alter publication supabase_realtime add table public.articles;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 6. Storage : bucket public "articles-photos"
--    Lecture publique via URL ; écriture réservée aux membres
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('articles-photos', 'articles-photos', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos_select_membres" on storage.objects;
drop policy if exists "photos_insert_membres" on storage.objects;
drop policy if exists "photos_update_membres" on storage.objects;
drop policy if exists "photos_delete_membres" on storage.objects;

create policy "photos_select_membres" on storage.objects
  for select to authenticated
  using (bucket_id = 'articles-photos' and public.est_membre());
create policy "photos_insert_membres" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'articles-photos' and public.est_membre());
create policy "photos_update_membres" on storage.objects
  for update to authenticated
  using (bucket_id = 'articles-photos' and public.est_membre());
create policy "photos_delete_membres" on storage.objects
  for delete to authenticated
  using (bucket_id = 'articles-photos' and public.est_membre());

do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;
end $$;

-- Temps réel sur les membres : un compte validé entre sans recharger
do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'membres'
  ) then
    alter publication supabase_realtime add table public.membres;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 7. Validation manuelle (facultatif : l'écran Réglages > Équipe le fait)
-- ---------------------------------------------------------------------
-- insert into public.membres (user_id, role)
-- select id, 'vendeuse' from auth.users where email = 'vendeuse@boutique.fr'
-- on conflict (user_id) do nothing;
