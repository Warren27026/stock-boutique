-- Ajoute les réservations, le journal et la restauration sans supprimer les données existantes.
BEGIN;

alter table public.articles add column if not exists reserved_at timestamptz;
alter table public.articles add column if not exists reservation_nom text;
alter table public.articles add column if not exists reservation_telephone text;
alter table public.articles add column if not exists reservation_echeance date;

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


COMMIT;
