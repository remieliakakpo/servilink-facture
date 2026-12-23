-- Tests de 0001_facture.sql. Chaque bloc échoue (exception) si une règle est cassée.
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'pro.a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'pro.b@test.local'),
  ('00000000-0000-0000-0000-0000000000ad', 'equipe@test.local');
insert into public.admins values ('00000000-0000-0000-0000-0000000000ad');

-- Pro A pousse son atelier et deux documents
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select public.pousser_atelier('{"nom":"Atelier A","metier":"Menuiserie","telephone":"90000000","premiumJusquau":"2099-01-01"}', '[]', now() - interval '1 minute');
select public.pousser_documents('[
  {"id":"d1","type":"devis","numero":"SL-0001","client_nom":"Client 1","total":100000,"donnees":{"statut":"envoye","paiements":[{"montant":1,"photo":"data:image/jpeg;base64,xxx"}],"suivi":[1]},"modifie_le":"2026-12-20T10:00:00Z"},
  {"id":"d2","type":"facture","numero":"FA-0001","client_nom":"Client 2","total":5000,"donnees":{"statut":"envoye"},"modifie_le":"2026-12-20T10:00:00Z"}
]');
do $$ begin
  if (select count(*) from public.documents) <> 2 then raise exception 'A doit voir ses 2 documents'; end if;
  if (select donnees ? 'premiumJusquau' from public.ateliers) then raise exception 'premium ne doit pas venir du téléphone'; end if;
end $$;
-- Une version plus ancienne n'écrase pas la plus récente
select public.pousser_documents('[{"id":"d1","type":"devis","numero":"SL-0001","client_nom":"Ancien","total":1,"donnees":{},"modifie_le":"2026-12-19T10:00:00Z"}]');
do $$ begin
  if (select client_nom from public.documents where id = 'd1') <> 'Client 1' then raise exception 'le plus récent doit gagner'; end if;
end $$;
-- Écriture directe interdite
do $$ begin
  begin update public.documents set total = 0; raise exception 'update direct permis';
  exception when insufficient_privilege then null; end;
  begin insert into public.abonnements values (auth.uid(), '2099-01-01'); raise exception 'auto-premium permis';
  exception when insufficient_privilege then null; end;
  if public.est_admin() then raise exception 'A ne doit pas être admin'; end if;
end $$;

-- Pro B ne voit rien de A
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if (select count(*) from public.documents) <> 0 or (select count(*) from public.ateliers) <> 0 then raise exception 'B voit les données de A'; end if;
  begin perform public.partager_document('d1'); raise exception 'B partage le doc de A';
  exception when raise_exception then if sqlerrm <> 'document introuvable' then raise; end if; end;
end $$;

-- A partage d1, le client (anon) le lit et l'accepte
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
create temp table j as select public.partager_document('d1') as jeton;
grant select on j to anon;
do $$ begin
  if (select public.partager_document('d1')) <> (select jeton from j) then raise exception 'le lien doit rester le même'; end if;
end $$;
reset role; set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $$ declare r jsonb; begin
  r := public.document_public((select jeton from j));
  if r is null then raise exception 'le client doit voir le devis'; end if;
  if r->'document' ? 'suivi' then raise exception 'suivi ne doit pas sortir'; end if;
  if r->'document'->'paiements'->0 ? 'photo' then raise exception 'photo de preuve ne doit pas sortir'; end if;
  if r->'atelier'->>'nom' <> 'Atelier A' then raise exception 'atelier manquant'; end if;
  if public.document_public('court') is not null then raise exception 'jeton court accepté'; end if;
  if public.document_public(repeat('x', 64)) is not null then raise exception 'faux jeton accepté'; end if;
  if not public.accepter_document((select jeton from j), 'Client 1') then raise exception 'acceptation refusée'; end if;
  if public.accepter_document((select jeton from j), 'Autre') then raise exception 'double acceptation'; end if;
  begin perform count(*) from public.documents; raise exception 'anon lit la table';
  exception when insufficient_privilege then null; end;
  begin perform public.consommer_dictee(); raise exception 'anon consomme une dictée';
  exception when insufficient_privilege then null; end;
end $$;
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
-- Après acceptation, le téléphone récupère le statut ; un envoi plus récent garde « accepte »
select public.pousser_documents('[{"id":"d1","type":"devis","numero":"SL-0001","client_nom":"Client 1","total":100000,"donnees":{"statut":"envoye"},"modifie_le":"2099-01-01T00:00:00Z"}]');
do $$ begin
  if (select donnees->>'statut' from public.documents where id = 'd1') <> 'accepte' then raise exception 'statut accepte perdu'; end if;
  if (select accepte_par from public.documents where id = 'd1') <> 'Client 1' then raise exception 'nom du client perdu'; end if;
end $$;

-- Dictées : 10 gratuites puis refus
do $$ declare i int; begin
  for i in 1..10 loop if not public.consommer_dictee() then raise exception 'dictée % refusée', i; end if; end loop;
  if public.consommer_dictee() then raise exception '11e dictée acceptée'; end if;
  if not public.consommer_dictee(true) then raise exception 'complément refusé'; end if;
end $$;

-- Demande Premium : A en crée une, ne peut ni la valider ni en créer une deuxième
insert into public.demandes_premium (reference, transaction, formule) values ('SLK-123456', 'MP2612.1234', 'mensuel');
do $$ begin
  begin insert into public.demandes_premium (reference, transaction, formule) values ('SLK-1', 'X', 'mensuel'); raise exception 'deux demandes en attente';
  exception when unique_violation then null; end;
  begin insert into public.demandes_premium (reference, transaction, formule, statut) values ('SLK-1', 'Y', 'mensuel', 'validee'); raise exception 'auto-validation';
  exception when insufficient_privilege or unique_violation then null; end;
  begin perform public.traiter_demande_premium((select id from public.demandes_premium limit 1), true); raise exception 'A valide sa propre demande';
  exception when raise_exception then if sqlerrm not like 'réservé%' then raise; end if; end;
  if (select count(*) from public.demandes_a_traiter()) <> 0 then raise exception 'A voit la liste admin'; end if;
end $$;

-- L'admin valide
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
do $$ declare fin timestamptz; begin
  if (select count(*) from public.demandes_a_traiter()) <> 1 then raise exception 'admin ne voit pas la demande'; end if;
  if (select nom from public.demandes_a_traiter()) <> 'Atelier A' then raise exception 'nom du pro absent'; end if;
  fin := public.traiter_demande_premium((select id from public.demandes_premium limit 1), true);
  if fin < now() + interval '29 days' then raise exception 'durée Premium fausse'; end if;
  begin perform public.traiter_demande_premium((select id from public.demandes_premium limit 1), true); raise exception 'double validation';
  exception when raise_exception then if sqlerrm not like 'demande déjà%' then raise; end if; end;
end $$;

-- A est Premium : dictées sans limite, nouvelle demande possible (renouvellement)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if not public.est_premium() then raise exception 'A devrait être Premium'; end if;
  if not public.consommer_dictee() then raise exception 'Premium limité'; end if;
  if (select count(*) from public.abonnements) <> 1 then raise exception 'A ne lit pas son abonnement'; end if;
end $$;
insert into public.demandes_premium (reference, transaction, formule) values ('SLK-123456', 'MP2701.9', 'annuel');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ad', false);
do $$ declare fin timestamptz; begin
  fin := public.traiter_demande_premium((select id from public.demandes_premium where formule = 'annuel'), true);
  if fin < now() + interval '394 days' then raise exception 'le renouvellement doit s''ajouter au reste'; end if;
end $$;
reset role;
select 'TOUS LES TESTS 0001 PASSENT' as resultat;
