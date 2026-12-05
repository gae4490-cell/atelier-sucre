-- Liens de paiement du solde : ils ne doivent pas expirer avec la session Stripe.
--
-- Avant : la tâche planifiée passait en « expire » tout paiement en attente dont la
-- session Stripe était terminée, y compris les liens de solde envoyés par le pâtissier.
-- Un client qui ouvrait le lien sans payer tout de suite (30 min) voyait ensuite
-- « Ce lien n'est plus valable ». Désormais, pour un solde, seule la session est
-- oubliée : le lien en ouvre une nouvelle à la visite suivante.
--
-- Migration NON destructive : elle remplace une seule fonction, aucune donnée supprimée.

create or replace function public.liberer_reservations_expirees() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.reservations set statut = 'expiree' where statut = 'en_attente' and expire_le <= now();
  get diagnostics n = row_count;

  update public.paiements p set statut = 'expire'
    where p.statut = 'en_attente' and p.type <> 'solde'
      and p.checkout_expire_le is not null and p.checkout_expire_le <= now();

  update public.paiements p set checkout_session_id = null, checkout_url = null, checkout_expire_le = null
    where p.statut = 'en_attente' and p.type = 'solde'
      and p.checkout_expire_le is not null and p.checkout_expire_le <= now();

  return n;
end $$;
