-- Programme bêta : codes d'invitation, accès offerts, candidatures, retours,
-- administrateurs de la plateforme et journal d'audit.
--
-- Principes :
--  * Les droits d'administrateur viennent UNIQUEMENT de la table plateforme_admins,
--    alimentée à la main en SQL par le propriétaire (jamais par l'application).
--  * Toutes les écritures sensibles passent par des fonctions security definer qui
--    vérifient l'appelant et écrivent dans admin_journal.
--  * Un atelier (et un compte) ne bénéficie qu'UNE fois d'une période offerte :
--    pas de cumul en enchaînant les codes.
--  * À l'expiration, rien n'est supprimé : offre_active() renvoie 'gratuit' dès que
--    fin_acces est dépassée, et les limites de l'offre Gratuit s'appliquent.
begin;

-- ---------------------------------------------------------------------------
-- Administrateurs et journal
-- ---------------------------------------------------------------------------
create table public.plateforme_admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  role        text not null default 'admin' check (role in ('proprietaire', 'admin')),
  created_at  timestamptz not null default now()
);

create table public.admin_journal (
  id          bigint generated always as identity primary key,
  admin_id    uuid references auth.users(id) on delete set null,
  action      text not null,
  cible       text,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index admin_journal_date_idx on public.admin_journal(created_at desc);

create function public.est_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
     and exists (select 1 from public.plateforme_admins where user_id = auth.uid());
$$;

create function public.exiger_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.est_admin() then
    raise exception 'admin_requis' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function public.journaliser(p_action text, p_cible text, p_details jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_journal (admin_id, action, cible, details)
  values (auth.uid(), p_action, p_cible, coalesce(p_details, '{}'::jsonb));
$$;

-- ---------------------------------------------------------------------------
-- Réglages de la plateforme (une seule ligne)
-- ---------------------------------------------------------------------------
create table public.plateforme_reglages (
  id                      boolean primary key default true check (id),
  beta_places_total       integer not null default 50 check (beta_places_total between 0 and 100000),
  beta_offre_page         text not null default 'pro' check (beta_offre_page in ('essentiel', 'pro', 'atelier')),
  beta_duree_page_jours   integer not null default 30 check (beta_duree_page_jours between 1 and 365),
  beta_candidatures_ouvertes boolean not null default true,
  -- Affichage seulement : la réduction réelle est le coupon Stripe STRIPE_COUPON_FONDATEUR.
  fondateur_remise_pct    integer not null default 20 check (fondateur_remise_pct between 0 and 100),
  fondateur_remise_mois   integer not null default 12 check (fondateur_remise_mois between 0 and 120),
  updated_at              timestamptz not null default now()
);
insert into public.plateforme_reglages default values;

-- ---------------------------------------------------------------------------
-- Codes d'invitation
-- ---------------------------------------------------------------------------
create table public.beta_codes (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique check (code ~ '^[A-Z0-9-]{4,40}$'),
  offre             text not null check (offre in ('essentiel', 'pro', 'atelier')),
  duree_jours       integer not null check (duree_jours between 1 and 365),
  max_utilisations  integer not null default 1 check (max_utilisations between 1 and 10000),
  utilisations      integer not null default 0 check (utilisations >= 0),
  email             text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  valide_jusqua     timestamptz,
  actif             boolean not null default true,
  note              text check (char_length(note) <= 200),
  cree_par          uuid references auth.users(id) on delete set null,
  created_at        timestamptz not null default now(),
  check (utilisations <= max_utilisations)
);

-- Une seule période offerte par atelier ET par compte (aucun cumul).
create table public.beta_acces (
  atelier_id      uuid primary key references public.ateliers(id) on delete cascade,
  user_id         uuid not null unique references auth.users(id) on delete cascade,
  code_id         uuid references public.beta_codes(id) on delete set null,
  source          text not null check (source in ('code', 'admin')),
  offre           text not null check (offre in ('essentiel', 'pro', 'atelier')),
  debut           timestamptz not null default now(),
  fin             timestamptz not null,
  prolongations   integer not null default 0,
  fondateur       boolean not null default true,
  created_at      timestamptz not null default now(),
  check (fin > debut)
);
create index beta_acces_fin_idx on public.beta_acces(fin);

-- ---------------------------------------------------------------------------
-- Candidatures (page /beta) et retours des bêta-testeurs
-- ---------------------------------------------------------------------------
create table public.beta_candidatures (
  id            uuid primary key default gen_random_uuid(),
  prenom        text not null check (char_length(prenom) between 1 and 60),
  email         text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  ville         text check (char_length(ville) <= 80),
  instagram     text check (char_length(instagram) <= 60),
  activite      text check (char_length(activite) <= 300),
  message       text check (char_length(message) <= 1500),
  statut        text not null default 'nouvelle' check (statut in ('nouvelle', 'acceptee', 'refusee')),
  code_id       uuid references public.beta_codes(id) on delete set null,
  created_at    timestamptz not null default now()
);
create unique index beta_candidatures_email_idx on public.beta_candidatures(lower(email));

create table public.retours (
  id          uuid primary key default gen_random_uuid(),
  atelier_id  uuid references public.ateliers(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  type        text not null check (type in ('bug', 'suggestion', 'question', 'autre')),
  message     text not null check (char_length(message) between 5 and 3000),
  page        text check (char_length(page) <= 300),
  statut      text not null default 'nouveau' check (statut in ('nouveau', 'en_cours', 'traite')),
  created_at  timestamptz not null default now()
);
create index retours_date_idx on public.retours(created_at desc);

-- ---------------------------------------------------------------------------
-- Fonctions pâtissier
-- ---------------------------------------------------------------------------

/** Places réellement restantes (affichées sur /beta). */
create function public.places_beta_restantes() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, r.beta_places_total - (select count(*)::int from public.beta_acces))
  from public.plateforme_reglages r;
$$;

/** Accorde une période (cœur commun code / admin). Suppose les contrôles d'appelant faits. */
create function public.accorder_beta(p_atelier uuid, p_user uuid, p_code uuid, p_source text, p_offre text, p_jours integer)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_ab public.abonnements;
  v_fin timestamptz := now() + make_interval(days => p_jours);
begin
  if exists (select 1 from public.beta_acces where atelier_id = p_atelier or user_id = p_user) then
    raise exception 'deja_beneficiaire' using errcode = 'P0001';
  end if;
  select * into v_ab from public.abonnements where atelier_id = p_atelier for update;
  -- Un abonnement payant en cours n'est jamais écrasé.
  if v_ab.stripe_subscription_id is not null and v_ab.statut in ('actif', 'essai', 'en_retard', 'incomplet') then
    raise exception 'abonnement_payant_actif' using errcode = 'P0001';
  end if;
  insert into public.beta_acces (atelier_id, user_id, code_id, source, offre, fin)
  values (p_atelier, p_user, p_code, p_source, p_offre, v_fin);
  insert into public.abonnements (atelier_id, offre, statut, fin_acces)
  values (p_atelier, p_offre, 'essai', v_fin)
  on conflict (atelier_id) do update set offre = excluded.offre, statut = 'essai', fin_acces = excluded.fin_acces;
  return v_fin;
end $$;

/** Activation d'un code par le pâtissier connecté (propriétaire de son atelier). */
create function public.activer_code_beta(p_code text)
returns table (offre text, fin timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_atelier uuid;
  v_email text;
  v_c public.beta_codes;
  v_fin timestamptz;
begin
  if v_uid is null then raise exception 'non_authentifie' using errcode = '42501'; end if;
  select m.atelier_id into v_atelier from public.atelier_membres m
   where m.user_id = v_uid and m.role = 'proprietaire' order by m.created_at limit 1;
  if v_atelier is null then raise exception 'atelier_requis' using errcode = 'P0001'; end if;

  select * into v_c from public.beta_codes c where c.code = upper(trim(p_code)) for update;
  if not found or not v_c.actif or (v_c.valide_jusqua is not null and v_c.valide_jusqua < now()) then
    raise exception 'code_invalide' using errcode = 'P0001';
  end if;
  if v_c.utilisations >= v_c.max_utilisations then
    raise exception 'code_epuise' using errcode = 'P0001';
  end if;
  if v_c.email is not null then
    select lower(u.email) into v_email from auth.users u where u.id = v_uid;
    if v_email is distinct from lower(v_c.email) then
      raise exception 'code_reserve' using errcode = 'P0001';
    end if;
  end if;

  v_fin := public.accorder_beta(v_atelier, v_uid, v_c.id, 'code', v_c.offre, v_c.duree_jours);
  update public.beta_codes set utilisations = utilisations + 1 where id = v_c.id;
  return query select v_c.offre, v_fin;
end $$;

-- ---------------------------------------------------------------------------
-- Fonctions administrateur (toutes journalisées)
-- ---------------------------------------------------------------------------
create function public.admin_creer_code(p_offre text, p_jours integer, p_max integer, p_email text, p_valide_jusqua timestamptz, p_note text, p_code text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_admin uuid := public.exiger_admin();
  v_code text := upper(coalesce(nullif(trim(p_code), ''), 'BETA-' || substr(md5(gen_random_uuid()::text), 1, 8)));
begin
  insert into public.beta_codes (code, offre, duree_jours, max_utilisations, email, valide_jusqua, note, cree_par)
  values (v_code, p_offre, p_jours, coalesce(p_max, 1), nullif(lower(trim(p_email)), ''), p_valide_jusqua, nullif(trim(p_note), ''), v_admin);
  perform public.journaliser('code_cree', v_code, jsonb_build_object('offre', p_offre, 'jours', p_jours, 'max', p_max, 'email', p_email));
  return v_code;
exception when unique_violation then
  raise exception 'code_existant' using errcode = 'P0001';
end $$;

create function public.admin_activer_code(p_id uuid, p_actif boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  perform public.exiger_admin();
  update public.beta_codes set actif = p_actif where id = p_id returning code into v_code;
  if v_code is null then raise exception 'introuvable' using errcode = 'P0001'; end if;
  perform public.journaliser(case when p_actif then 'code_reactive' else 'code_desactive' end, v_code, '{}');
end $$;

/** Offre directement une période à un atelier (sans code). */
create function public.admin_offrir(p_atelier uuid, p_offre text, p_jours integer)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid;
  v_fin timestamptz;
begin
  perform public.exiger_admin();
  if p_jours not between 1 and 365 then raise exception 'duree_invalide' using errcode = 'P0001'; end if;
  select user_id into v_user from public.atelier_membres
   where atelier_id = p_atelier and role = 'proprietaire' order by created_at limit 1;
  if v_user is null then raise exception 'introuvable' using errcode = 'P0001'; end if;
  v_fin := public.accorder_beta(p_atelier, v_user, null, 'admin', p_offre, p_jours);
  perform public.journaliser('acces_offert', p_atelier::text, jsonb_build_object('offre', p_offre, 'jours', p_jours));
  return v_fin;
end $$;

/** Prolonge une période en cours ou expirée (seulement si aucun abonnement payant n'a pris le relais). */
create function public.admin_prolonger(p_atelier uuid, p_jours integer)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_b public.beta_acces;
  v_ab public.abonnements;
  v_fin timestamptz;
begin
  perform public.exiger_admin();
  if p_jours not between 1 and 365 then raise exception 'duree_invalide' using errcode = 'P0001'; end if;
  select * into v_b from public.beta_acces where atelier_id = p_atelier for update;
  if not found then raise exception 'introuvable' using errcode = 'P0001'; end if;
  select * into v_ab from public.abonnements where atelier_id = p_atelier for update;
  if v_ab.stripe_subscription_id is not null and v_ab.statut in ('actif', 'essai', 'en_retard', 'incomplet') then
    raise exception 'abonnement_payant_actif' using errcode = 'P0001';
  end if;
  v_fin := greatest(v_b.fin, now()) + make_interval(days => p_jours);
  update public.beta_acces set fin = v_fin, prolongations = prolongations + 1 where atelier_id = p_atelier;
  update public.abonnements set offre = v_b.offre, statut = 'essai', fin_acces = v_fin where atelier_id = p_atelier;
  perform public.journaliser('acces_prolonge', p_atelier::text, jsonb_build_object('jours', p_jours, 'fin', v_fin));
  return v_fin;
end $$;

create function public.admin_regler_beta(p_places integer, p_ouvertes boolean, p_remise_pct integer, p_remise_mois integer)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exiger_admin();
  update public.plateforme_reglages
     set beta_places_total = p_places, beta_candidatures_ouvertes = p_ouvertes,
         fondateur_remise_pct = p_remise_pct, fondateur_remise_mois = p_remise_mois, updated_at = now();
  perform public.journaliser('reglages_beta', null,
    jsonb_build_object('places', p_places, 'ouvertes', p_ouvertes, 'remise_pct', p_remise_pct, 'remise_mois', p_remise_mois));
end $$;

/** Accepte une candidature : crée un code nominatif à usage unique. */
create function public.admin_accepter_candidature(p_id uuid, p_offre text, p_jours integer)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_c public.beta_candidatures;
  v_code text;
begin
  perform public.exiger_admin();
  select * into v_c from public.beta_candidatures where id = p_id for update;
  if not found then raise exception 'introuvable' using errcode = 'P0001'; end if;
  if v_c.statut = 'acceptee' then raise exception 'deja_acceptee' using errcode = 'P0001'; end if;
  v_code := public.admin_creer_code(p_offre, p_jours, 1, v_c.email, now() + interval '60 days', 'Candidature ' || v_c.prenom);
  update public.beta_candidatures
     set statut = 'acceptee', code_id = (select id from public.beta_codes where code = v_code)
   where id = p_id;
  perform public.journaliser('candidature_acceptee', v_c.email, jsonb_build_object('code', v_code));
  return v_code;
end $$;

create function public.admin_refuser_candidature(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exiger_admin();
  update public.beta_candidatures set statut = 'refusee' where id = p_id and statut = 'nouvelle';
  perform public.journaliser('candidature_refusee', p_id::text, '{}');
end $$;

create function public.admin_traiter_retour(p_id uuid, p_statut text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exiger_admin();
  update public.retours set statut = p_statut where id = p_id;
  perform public.journaliser('retour_' || p_statut, p_id::text, '{}');
end $$;

-- ---------------------------------------------------------------------------
-- Droits
-- ---------------------------------------------------------------------------
alter table public.plateforme_admins   enable row level security;
alter table public.admin_journal       enable row level security;
alter table public.plateforme_reglages enable row level security;
alter table public.beta_codes          enable row level security;
alter table public.beta_acces          enable row level security;
alter table public.beta_candidatures   enable row level security;
alter table public.retours             enable row level security;

revoke all on public.plateforme_admins, public.admin_journal, public.plateforme_reglages,
  public.beta_codes, public.beta_acces, public.beta_candidatures, public.retours from anon, authenticated;

-- Le pâtissier lit sa propre période offerte ; il peut envoyer des retours pour son atelier.
grant select on public.beta_acces to authenticated;
create policy beta_acces_lecture on public.beta_acces for select to authenticated
  using (public.est_membre(atelier_id) or public.est_admin());

grant select on public.plateforme_reglages to anon, authenticated;
create policy reglages_plateforme_lecture on public.plateforme_reglages for select using (true);

grant insert on public.retours to authenticated;
create policy retours_ajout on public.retours for insert to authenticated
  with check (user_id = auth.uid() and (atelier_id is null or public.est_membre(atelier_id)));

-- Lecture admin (en plus du rôle service côté serveur).
grant select on public.beta_codes, public.beta_candidatures, public.retours, public.admin_journal, public.plateforme_admins to authenticated;
create policy beta_codes_admin on public.beta_codes for select to authenticated using (public.est_admin());
create policy candidatures_admin on public.beta_candidatures for select to authenticated using (public.est_admin());
create policy retours_admin on public.retours for select to authenticated using (public.est_admin());
create policy journal_admin on public.admin_journal for select to authenticated using (public.est_admin());
create policy admins_lecture on public.plateforme_admins for select to authenticated
  using (user_id = auth.uid() or public.est_admin());

grant all on public.plateforme_admins, public.admin_journal, public.plateforme_reglages,
  public.beta_codes, public.beta_acces, public.beta_candidatures, public.retours to service_role;

-- Une fonction nouvellement créée est exécutable par PUBLIC : on retire tout, puis on accorde.
revoke execute on function
  public.est_admin(), public.exiger_admin(), public.journaliser(text, text, jsonb),
  public.places_beta_restantes(), public.accorder_beta(uuid, uuid, uuid, text, text, integer),
  public.activer_code_beta(text),
  public.admin_creer_code(text, integer, integer, text, timestamptz, text, text),
  public.admin_activer_code(uuid, boolean), public.admin_offrir(uuid, text, integer),
  public.admin_prolonger(uuid, integer), public.admin_regler_beta(integer, boolean, integer, integer),
  public.admin_accepter_candidature(uuid, text, integer), public.admin_refuser_candidature(uuid),
  public.admin_traiter_retour(uuid, text)
from public, anon, authenticated;
grant execute on function public.est_admin() to authenticated, service_role;
grant execute on function public.exiger_admin() to authenticated;
grant execute on function public.places_beta_restantes() to anon, authenticated, service_role;
grant execute on function public.activer_code_beta(text) to authenticated;
grant execute on function public.admin_creer_code(text, integer, integer, text, timestamptz, text, text) to authenticated;
grant execute on function public.admin_activer_code(uuid, boolean) to authenticated;
grant execute on function public.admin_offrir(uuid, text, integer) to authenticated;
grant execute on function public.admin_prolonger(uuid, integer) to authenticated;
grant execute on function public.admin_regler_beta(integer, boolean, integer, integer) to authenticated;
grant execute on function public.admin_accepter_candidature(uuid, text, integer) to authenticated;
grant execute on function public.admin_refuser_candidature(uuid) to authenticated;
grant execute on function public.admin_traiter_retour(uuid, text) to authenticated;

commit;
