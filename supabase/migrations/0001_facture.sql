-- ServiLink « Votre facture en un clic » : comptes, synchronisation, page client, Premium.
-- À exécuter une fois dans l'éditeur SQL de Supabase (projet séparé de l'ancien annuaire).

-- ============ Comptes et rôles ============

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ajoute_le timestamptz not null default now()
);
alter table public.admins enable row level security;
-- Aucune règle : personne ne lit ni n'écrit cette table depuis l'appli. On ajoute un admin en SQL.

create or replace function public.est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- ============ Atelier (profil du pro) ============

create table public.ateliers (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nom text not null default '',
  metier text not null default '',
  telephone text not null default '',
  donnees jsonb not null default '{}'::jsonb,  -- fiche complète (logo, cachet, signature, NIF…)
  catalogue jsonb not null default '[]'::jsonb,
  modifie_le timestamptz not null default now(),
  cree_le timestamptz not null default now()
);
alter table public.ateliers enable row level security;
create policy "atelier : le pro lit le sien" on public.ateliers for select using (user_id = auth.uid() or public.est_admin());
-- L'écriture passe par pousser_atelier() (dernier modifié gagne).

-- ============ Abonnements (écrits seulement par l'admin) ============

create table public.abonnements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  premium_jusquau timestamptz not null,
  modifie_le timestamptz not null default now()
);
alter table public.abonnements enable row level security;
create policy "abonnement : le pro lit le sien" on public.abonnements for select using (user_id = auth.uid() or public.est_admin());

create or replace function public.est_premium(u uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.abonnements where user_id = u and premium_jusquau > now())
$$;

-- ============ Documents ============

create table public.documents (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,                       -- identifiant créé sur le téléphone
  type text not null check (type in ('devis', 'facture', 'recu')),
  numero text not null default '',
  client_nom text not null default '',
  total bigint not null default 0,
  donnees jsonb not null,                 -- le document complet, sans les photos
  modifie_le timestamptz not null,       -- heure de la modification sur le téléphone
  synchro_le timestamptz not null default now(), -- heure d'arrivée sur le serveur (sert à la récupération)
  supprime boolean not null default false,
  jeton text unique,                      -- lien public envoyé au client
  accepte_le timestamptz,
  accepte_par text,
  primary key (user_id, id)
);
create index documents_synchro on public.documents (user_id, synchro_le);
alter table public.documents enable row level security;
create policy "documents : le pro lit les siens" on public.documents for select using (user_id = auth.uid());
-- L'écriture passe par pousser_documents().

-- ============ Synchronisation (le plus récent gagne) ============

create or replace function public.pousser_atelier(p_donnees jsonb, p_catalogue jsonb, p_modifie_le timestamptz)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if octet_length(p_donnees::text) > 1500000 then raise exception 'fiche trop lourde'; end if;
  -- Les champs Premium ne viennent jamais du téléphone.
  p_donnees := p_donnees - 'premiumJusquau' - 'premiumDemande';
  insert into public.ateliers as a (user_id, nom, metier, telephone, donnees, catalogue, modifie_le)
  values (auth.uid(), coalesce(p_donnees->>'nom', ''), coalesce(p_donnees->>'metier', ''), coalesce(p_donnees->>'telephone', ''),
          p_donnees, coalesce(p_catalogue, '[]'::jsonb), least(p_modifie_le, now()))
  on conflict (user_id) do update
    set nom = excluded.nom, metier = excluded.metier, telephone = excluded.telephone,
        donnees = excluded.donnees, catalogue = excluded.catalogue, modifie_le = excluded.modifie_le
    where a.modifie_le < excluded.modifie_le;
end $$;

-- p_docs : tableau de {id, type, numero, client_nom, total, donnees, modifie_le, supprime}
create or replace function public.pousser_documents(p_docs jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare d jsonb; n integer := 0;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if jsonb_typeof(p_docs) <> 'array' or jsonb_array_length(p_docs) > 200 then raise exception 'envoi invalide'; end if;
  for d in select * from jsonb_array_elements(p_docs) loop
    if octet_length((d->'donnees')::text) > 300000 then raise exception 'document trop lourd : %', d->>'id'; end if;
    insert into public.documents as x (user_id, id, type, numero, client_nom, total, donnees, modifie_le, supprime)
    values (auth.uid(), d->>'id', d->>'type', coalesce(d->>'numero', ''), left(coalesce(d->>'client_nom', ''), 200),
            coalesce((d->>'total')::bigint, 0), d->'donnees', least((d->>'modifie_le')::timestamptz, now()), coalesce((d->>'supprime')::boolean, false))
    on conflict (user_id, id) do update
      set type = excluded.type, numero = excluded.numero, client_nom = excluded.client_nom, total = excluded.total,
          donnees = case when x.accepte_le is not null then jsonb_set(excluded.donnees, '{statut}', '"accepte"') else excluded.donnees end,
          modifie_le = excluded.modifie_le, synchro_le = now(), supprime = excluded.supprime
      where x.modifie_le < excluded.modifie_le;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ============ Page client « Accepter le devis » ============

create or replace function public.partager_document(p_id text) returns text
language plpgsql security definer set search_path = public as $$
declare j text;
begin
  update public.documents set jeton = coalesce(jeton, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
  where user_id = auth.uid() and id = p_id and not supprime
  returning jeton into j;
  if j is null then raise exception 'document introuvable'; end if;
  return j;
end $$;

-- Ce que voit le client (sans compte). Les photos de preuve de paiement ne sortent jamais.
create or replace function public.document_public(p_jeton text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'document', d.donnees - 'suivi' || jsonb_build_object(
        'paiements', coalesce((select jsonb_agg(p - 'photo') from jsonb_array_elements(d.donnees->'paiements') p), '[]'::jsonb)),
    'atelier', a.donnees || jsonb_build_object('premiumJusquau', ab.premium_jusquau),
    'accepte_le', d.accepte_le,
    'accepte_par', d.accepte_par)
  from public.documents d
  join public.ateliers a on a.user_id = d.user_id
  left join public.abonnements ab on ab.user_id = d.user_id
  where length(p_jeton) >= 32 and d.jeton = p_jeton and not d.supprime
$$;

create or replace function public.accepter_document(p_jeton text, p_nom text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.documents
     set accepte_le = now(), accepte_par = left(nullif(trim(p_nom), ''), 120),
         donnees = jsonb_set(donnees, '{statut}', '"accepte"'), modifie_le = now(), synchro_le = now()
   where length(p_jeton) >= 32 and jeton = p_jeton and not supprime and type = 'devis' and accepte_le is null;
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- ============ Premium : demandes et validation par l'admin ============

create table public.demandes_premium (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reference text not null,
  transaction text not null,
  formule text not null check (formule in ('mensuel', 'annuel')),
  statut text not null default 'en_verification' check (statut in ('en_verification', 'validee', 'refusee')),
  motif text,
  cree_le timestamptz not null default now(),
  traite_le timestamptz,
  traite_par uuid
);
alter table public.demandes_premium enable row level security;
create policy "demande : le pro voit les siennes" on public.demandes_premium for select using (user_id = auth.uid() or public.est_admin());
create policy "demande : le pro en crée" on public.demandes_premium for insert
  with check (user_id = auth.uid() and statut = 'en_verification' and motif is null and traite_le is null and traite_par is null
              and length(transaction) between 1 and 80 and length(reference) between 1 and 40);
-- Une seule demande en attente à la fois par pro.
create unique index demande_en_attente on public.demandes_premium (user_id) where statut = 'en_verification';

create or replace function public.traiter_demande_premium(p_id uuid, p_accepter boolean, p_motif text default null)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare dem public.demandes_premium; fin timestamptz;
begin
  if not public.est_admin() then raise exception 'réservé à l''équipe'; end if;
  select * into dem from public.demandes_premium where id = p_id for update;
  if dem.id is null or dem.statut <> 'en_verification' then raise exception 'demande déjà traitée ou introuvable'; end if;
  if p_accepter then
    select greatest(coalesce(max(premium_jusquau), now()), now()) + case dem.formule when 'annuel' then interval '365 days' else interval '30 days' end
      into fin from public.abonnements where user_id = dem.user_id;
    insert into public.abonnements (user_id, premium_jusquau) values (dem.user_id, fin)
      on conflict (user_id) do update set premium_jusquau = excluded.premium_jusquau, modifie_le = now();
  end if;
  update public.demandes_premium set statut = case when p_accepter then 'validee' else 'refusee' end,
         motif = p_motif, traite_le = now(), traite_par = auth.uid() where id = p_id;
  return fin;
end $$;

-- Vue pour l'écran admin : demandes avec le nom et le téléphone du pro.
create or replace function public.demandes_a_traiter() returns table (
  id uuid, cree_le timestamptz, reference text, transaction text, formule text, statut text,
  nom text, telephone text, email text, premium_jusquau timestamptz)
language sql stable security definer set search_path = public as $$
  select d.id, d.cree_le, d.reference, d.transaction, d.formule, d.statut,
         a.nom, a.telephone, u.email, ab.premium_jusquau
    from public.demandes_premium d
    left join public.ateliers a on a.user_id = d.user_id
    left join auth.users u on u.id = d.user_id
    left join public.abonnements ab on ab.user_id = d.user_id
   where public.est_admin()
   order by (d.statut = 'en_verification') desc, d.cree_le desc
   limit 200
$$;

-- ============ Dictées : quota contrôlé par le serveur ============

create table public.usage_dictees (
  user_id uuid not null references auth.users (id) on delete cascade,
  mois text not null,
  dictees integer not null default 0,
  complements integer not null default 0,
  primary key (user_id, mois)
);
alter table public.usage_dictees enable row level security;
create policy "usage : le pro lit le sien" on public.usage_dictees for select using (user_id = auth.uid());

-- Version gratuite : 10 dictées et 30 compléments (« Parler à nouveau ») par mois. Premium : sans limite.
create or replace function public.consommer_dictee(p_complement boolean default false) returns boolean
language plpgsql security definer set search_path = public as $$
declare m text := to_char(now() at time zone 'Africa/Lome', 'YYYY-MM'); u public.usage_dictees;
begin
  if auth.uid() is null then return false; end if;
  insert into public.usage_dictees (user_id, mois) values (auth.uid(), m) on conflict do nothing;
  select * into u from public.usage_dictees where user_id = auth.uid() and mois = m for update;
  if not public.est_premium() then
    if p_complement and u.complements >= 30 then return false; end if;
    if not p_complement and u.dictees >= 10 then return false; end if;
  end if;
  update public.usage_dictees
     set dictees = dictees + (case when p_complement then 0 else 1 end),
         complements = complements + (case when p_complement then 1 else 0 end)
   where user_id = auth.uid() and mois = m;
  return true;
end $$;

-- ============ Droits ============

revoke all on public.admins, public.abonnements, public.usage_dictees from anon, authenticated;
grant select on public.abonnements, public.usage_dictees to authenticated;
revoke insert, update, delete on public.ateliers, public.documents from anon, authenticated;
revoke all on public.ateliers, public.documents, public.demandes_premium from anon;
grant select on public.ateliers, public.documents to authenticated;
grant select, insert on public.demandes_premium to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.document_public(text), public.accepter_document(text, text) to anon, authenticated;
grant execute on function public.est_admin(), public.est_premium(uuid), public.pousser_atelier(jsonb, jsonb, timestamptz),
  public.pousser_documents(jsonb), public.partager_document(text), public.traiter_demande_premium(uuid, boolean, text),
  public.demandes_a_traiter(), public.consommer_dictee(boolean) to authenticated;
