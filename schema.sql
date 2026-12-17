-- =====================================================================
--  Réserve — Gestion de stock boutique
--  Script d'initialisation Supabase (à exécuter dans SQL Editor)
--  Idempotent : peut être relancé sans casser l'existant.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Types énumérés
-- ---------------------------------------------------------------------
do $$ begin
  create type public.categorie_article as enum (
    'Vêtement Homme',
    'Vêtement Femme',
    'Chaussures Homme',
    'Chaussures Femme',
    'Accessoires'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.statut_article as enum (
    'En stock',
    'Réservé',
    'Vendu',
    'Retourné / Défectueux'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. Membres autorisés (seuls ces comptes accèdent aux données)
-- ---------------------------------------------------------------------
create table if not exists public.membres (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'vendeuse' check (role in ('gerant', 'vendeuse')),
  created_at timestamptz not null default now()
);

alter table public.membres enable row level security;

create or replace function public.est_membre()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.membres where user_id = auth.uid());
$$;

revoke all on function public.est_membre() from public;
grant execute on function public.est_membre() to authenticated;

drop policy if exists "membres_lecture_soi" on public.membres;
create policy "membres_lecture_soi" on public.membres
  for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 3. Table articles
-- ---------------------------------------------------------------------
create table if not exists public.articles (
  id              uuid primary key default gen_random_uuid(),
  nom             text not null check (char_length(btrim(nom)) > 0),
  categorie       public.categorie_article not null,
  taille          text,
  couleur         text,
  prix_achat      numeric(10,2) check (prix_achat is null or prix_achat >= 0),
  prix_affiche    numeric(10,2) not null check (prix_affiche >= 0),
  prix_vendu_reel numeric(10,2) check (prix_vendu_reel is null or prix_vendu_reel >= 0),
  statut          public.statut_article not null default 'En stock',
  photo_url       text,
  quantite        integer not null default 1 check (quantite >= 0),
  notes           text,
  created_by      uuid default auth.uid() references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  sold_at         timestamptz
);

comment on column public.articles.prix_vendu_reel is
  'Prix unitaire réellement encaissé. CA d''une ligne = prix_vendu_reel * quantite.';

create index if not exists articles_statut_idx     on public.articles (statut);
create index if not exists articles_categorie_idx  on public.articles (categorie);
create index if not exists articles_created_at_idx on public.articles (created_at desc);
create index if not exists articles_sold_at_idx    on public.articles (sold_at desc) where sold_at is not null;

-- Cohérence statut / vente : un article non vendu n'a ni prix réel ni date de vente
create or replace function public.articles_normaliser_vente()
returns trigger
language plpgsql
as $$
begin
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

-- ---------------------------------------------------------------------
-- 7. Ajouter un membre (à faire après avoir créé le compte dans
--    Authentication > Users). Remplacez l'email.
-- ---------------------------------------------------------------------
-- insert into public.membres (user_id, role)
-- select id, 'gerant' from auth.users where email = 'vous@boutique.fr'
-- on conflict (user_id) do nothing;
