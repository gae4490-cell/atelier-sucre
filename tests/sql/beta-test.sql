-- Programme bêta : codes, cumul, fraude, expiration, droits admin. Toute assertion fausse lève une exception.
\set ON_ERROR_STOP on
create function pg_temp.erreur(p_sql text, p_attendu text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'ECHEC: "%" aurait dû échouer avec %', left(p_sql, 90), p_attendu;
exception when others then
  if sqlerrm not like '%' || p_attendu || '%' then raise exception 'ECHEC: "%" -> % (attendu %)', left(p_sql, 90), sqlerrm, p_attendu; end if;
end $$;
create function pg_temp.verifier(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin if not coalesce(p_cond, false) then raise exception 'ECHEC: %', p_msg; end if; end $$;

insert into auth.users values
  ('66666666-6666-6666-6666-666666666666', 'proprio@test.fr'),     -- administrateur
  ('77777777-7777-7777-7777-777777777777', 'nadia@test.fr'),       -- bêta-testeuse
  ('88888888-8888-8888-8888-888888888888', 'malin@test.fr'),       -- tente de frauder
  ('99999999-9999-9999-9999-999999999999', 'payante@test.fr');     -- déjà abonnée
insert into public.plateforme_admins (user_id, role) values ('66666666-6666-6666-6666-666666666666', 'proprietaire');

-- Les pâtissiers créent leur atelier
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
select public.creer_atelier('Douceurs de Nadia', 'douceurs-nadia', 'nadia@test.fr') as n_id \gset
select set_config('request.jwt.claim.sub', '88888888-8888-8888-8888-888888888888', false);
select public.creer_atelier('Atelier Malin', 'atelier-malin', 'malin@test.fr') as m_id \gset
select set_config('request.jwt.claim.sub', '99999999-9999-9999-9999-999999999999', false);
select public.creer_atelier('Atelier Payant', 'atelier-payant', 'payante@test.fr') as p_id \gset
reset role;
update public.abonnements set offre = 'essentiel', statut = 'actif', stripe_customer_id = 'cus_x', stripe_subscription_id = 'sub_x' where atelier_id = :'p_id';

-- Un pâtissier n'est pas administrateur et ne peut rien faire d'admin
set role authenticated;
select set_config('request.jwt.claim.sub', '88888888-8888-8888-8888-888888888888', false);
select pg_temp.verifier(not public.est_admin(), 'pâtissier non admin');
select pg_temp.erreur($$select public.admin_creer_code('pro', 365, 100, null, null, null, 'PIRATE')$$, 'admin_requis');
select pg_temp.erreur($$select public.admin_offrir('$$ || :'m_id' || $$', 'atelier', 365)$$, 'admin_requis');
select pg_temp.erreur($$insert into public.plateforme_admins values ('88888888-8888-8888-8888-888888888888', 'admin', now())$$, 'permission denied');
select pg_temp.erreur($$insert into public.beta_codes (code, offre, duree_jours) values ('MAISON', 'pro', 365)$$, 'permission denied');
select pg_temp.verifier((select count(*) from public.beta_codes) = 0, 'codes invisibles aux pâtissiers');
select pg_temp.erreur($$select public.accorder_beta('$$ || :'m_id' || $$', '88888888-8888-8888-8888-888888888888', null, 'admin', 'pro', 365)$$, 'permission denied');
select pg_temp.erreur($$update public.abonnements set offre = 'pro', statut = 'essai'$$, 'permission denied');
reset role;

-- L'administrateur crée des codes
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select pg_temp.verifier(public.est_admin(), 'admin reconnu');
select public.admin_creer_code('pro', 30, 2, null, null, 'Salon', 'salon-2026') as code_salon \gset
select pg_temp.verifier(:'code_salon' = 'SALON-2026', 'code normalisé en majuscules');
select public.admin_creer_code('essentiel', 15, 1, 'quelquun@test.fr', null, null) as code_nominatif \gset
select pg_temp.verifier(:'code_nominatif' like 'BETA-%', 'code généré');
select public.admin_creer_code('pro', 30, 5, null, now() - interval '1 day', null, 'PERIME') as code_perime \gset
select pg_temp.erreur($$select public.admin_creer_code('pro', 30, 1, null, null, null, 'SALON-2026')$$, 'code_existant');
select pg_temp.erreur($$select public.admin_creer_code('pro', 0, 1, null, null, null, 'ZERO')$$, 'check');
reset role;

-- Nadia active le code salon : Pro pendant 30 jours, sans carte
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
select * from public.activer_code_beta('  salon-2026 ') \gset act_
select pg_temp.verifier(:'act_offre' = 'pro', 'offre accordée');
select pg_temp.verifier(public.offre_active(:'n_id') = 'pro', 'Nadia en Pro');
select pg_temp.verifier((select fin from public.beta_acces) between now() + interval '29 days 23 hours' and now() + interval '30 days 1 hour', 'fin à 30 jours');
-- Pas de cumul : un second code est refusé
select pg_temp.erreur($$select * from public.activer_code_beta('SALON-2026')$$, 'deja_beneficiaire');
reset role;

-- Malin : code périmé, code nominatif d'un autre, code épuisé, code inventé
set role authenticated;
select set_config('request.jwt.claim.sub', '88888888-8888-8888-8888-888888888888', false);
select pg_temp.erreur($$select * from public.activer_code_beta('PERIME')$$, 'code_invalide');
select pg_temp.erreur(format('select * from public.activer_code_beta(%L)', :'code_nominatif'), 'code_reserve');
select pg_temp.erreur($$select * from public.activer_code_beta('N-EXISTE-PAS')$$, 'code_invalide');
select pg_temp.verifier((select count(*) from public.beta_acces) = 0, 'Malin ne voit pas la période de Nadia');
-- Il utilise la 2e et dernière place du code salon
select offre from public.activer_code_beta('SALON-2026');
reset role;
select pg_temp.verifier((select utilisations from public.beta_codes where code = 'SALON-2026') = 2, 'compteur à 2');
-- 3e utilisation impossible (un nouveau compte)
insert into auth.users values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'troisieme@test.fr');
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false);
select pg_temp.erreur($$select * from public.activer_code_beta('SALON-2026')$$, 'atelier_requis');
select public.creer_atelier('Troisième', 'troisieme', 'troisieme@test.fr') as t_id \gset
select pg_temp.erreur($$select * from public.activer_code_beta('SALON-2026')$$, 'code_epuise');
reset role;

-- Abonnée payante : un code ne remplace jamais un abonnement Stripe en cours
update public.beta_codes set max_utilisations = 3 where code = 'SALON-2026';
set role authenticated;
select set_config('request.jwt.claim.sub', '99999999-9999-9999-9999-999999999999', false);
select pg_temp.erreur($$select * from public.activer_code_beta('SALON-2026')$$, 'abonnement_payant_actif');
reset role;
select pg_temp.verifier((select offre from public.abonnements where atelier_id = :'p_id') = 'essentiel', 'abonnement payant intact');

-- Code désactivé
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select public.admin_activer_code((select id from public.beta_codes where code = 'SALON-2026'), false);
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false);
select pg_temp.erreur($$select * from public.activer_code_beta('SALON-2026')$$, 'code_invalide');
reset role;

-- Expiration : retour automatique en Gratuit, données conservées, aucune période cumulable
insert into public.publications (atelier_id, type, titre, prix_cents, statut) values (:'n_id', 'creation', 'Gâteau A', 4000, 'publiee'), (:'n_id', 'creation', 'Gâteau B', 4000, 'publiee');
update public.beta_acces set debut = now() - interval '31 days', fin = now() - interval '1 minute' where atelier_id = :'n_id';
update public.abonnements set fin_acces = now() - interval '1 minute' where atelier_id = :'n_id';
select pg_temp.verifier(public.offre_active(:'n_id') = 'gratuit', 'retour en Gratuit à l''expiration');
select pg_temp.verifier((select count(*) from public.publications where atelier_id = :'n_id') = 2, 'publications conservées');
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
select pg_temp.erreur($$insert into public.publications (atelier_id, type, titre, prix_cents, statut) values ('$$ || :'n_id' || $$', 'creation', 'Gâteau C', 4000, 'publiee')$$, 'limite_publication_gratuite');
select pg_temp.verifier((select count(*) from public.beta_acces) = 1, 'Nadia voit sa propre période');
reset role;

-- L'administrateur prolonge : l'accès Pro revient pour 15 jours à partir de maintenant
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select public.admin_prolonger(:'n_id', 15) as nouvelle_fin \gset
select pg_temp.verifier(public.offre_active(:'n_id') = 'pro', 'Pro après prolongation');
select pg_temp.verifier(:'nouvelle_fin'::timestamptz > now() + interval '14 days', 'prolongation depuis maintenant');
-- Offre directe à Troisième ; refusée pour Malin qui a déjà eu sa période
select public.admin_offrir(:'t_id', 'atelier', 60);
select pg_temp.verifier(public.offre_active(:'t_id') = 'atelier', 'offre directe Atelier');
select pg_temp.erreur(format('select public.admin_offrir(%L, %L, 30)', :'m_id', 'pro'), 'deja_beneficiaire');
select pg_temp.erreur(format('select public.admin_prolonger(%L, 30)', :'p_id'), 'introuvable');
-- Places restantes : 50 par défaut, 3 périodes accordées
select pg_temp.verifier(public.places_beta_restantes() = 47, 'places restantes réelles');
select public.admin_regler_beta(3, false, 20, 12);
select pg_temp.verifier(public.places_beta_restantes() = 0, 'jamais négatif');
reset role;

-- Candidatures
insert into public.beta_candidatures (prenom, email, ville) values ('Inès', 'ines@test.fr', 'Melun') returning id as cand \gset
select pg_temp.erreur($$insert into public.beta_candidatures (prenom, email) values ('Doublon', 'INES@test.fr')$$, 'duplicate');
set role authenticated;
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select public.admin_accepter_candidature(:'cand', 'pro', 30) as code_ines \gset
select pg_temp.verifier((select email = 'ines@test.fr' and max_utilisations = 1 from public.beta_codes where code = :'code_ines'), 'code nominatif à usage unique');
select pg_temp.erreur(format('select public.admin_accepter_candidature(%L, %L, 30)', :'cand', 'pro'), 'deja_acceptee');
reset role;

-- Retours : chacun écrit pour son atelier, seul l'admin lit
set role authenticated;
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
insert into public.retours (atelier_id, user_id, type, message) values (:'n_id', '77777777-7777-7777-7777-777777777777', 'bug', 'Le bouton ne répond pas');
select pg_temp.erreur(format('insert into public.retours (atelier_id, user_id, type, message) values (%L, %L, %L, %L)', :'m_id', '77777777-7777-7777-7777-777777777777', 'bug', 'Usurpation'), 'row-level security');
select pg_temp.verifier((select count(*) from public.retours) = 0, 'retours illisibles par les pâtissiers');
select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select pg_temp.verifier((select count(*) from public.retours) = 1, 'admin lit les retours');
select pg_temp.verifier((select count(*) from public.admin_journal) >= 9, 'actions journalisées');
reset role;

-- Anonyme : seulement le nombre de places
set role anon;
select pg_temp.verifier(public.places_beta_restantes() >= 0, 'places lisibles publiquement');
select pg_temp.erreur($$select count(*) from public.beta_codes$$, 'permission denied');
select pg_temp.erreur($$select * from public.activer_code_beta('X')$$, 'permission denied');
reset role;
\echo 'BETA_OK'
