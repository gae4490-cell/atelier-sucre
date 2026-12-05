import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { exigerAtelier, exigerUtilisateur } from "@/lib/atelier";
import { createAdminClient } from "@/lib/supabase/admin";
import { joursRestants, type OffreBeta } from "@/lib/beta-calcul";

export type PeriodeBeta = {
  offre: OffreBeta;
  debut: string;
  fin: string;
  joursRestants: number;
  active: boolean;
  fondateur: boolean;
  source: "code" | "admin";
};

export type ReglagesPlateforme = {
  beta_places_total: number;
  beta_offre_page: OffreBeta;
  beta_duree_page_jours: number;
  beta_candidatures_ouvertes: boolean;
  fondateur_remise_pct: number;
  fondateur_remise_mois: number;
};

/** Période offerte de l'atelier connecté (lue via RLS), ou null. */
export const periodeBetaCourante = cache(async (): Promise<PeriodeBeta | null> => {
  const { supabase, atelier } = await exigerAtelier();
  const { data } = await supabase
    .from("beta_acces")
    .select("offre, debut, fin, fondateur, source")
    .eq("atelier_id", atelier.id)
    .maybeSingle();
  if (!data) return null;
  const j = joursRestants(data.fin);
  return { ...(data as Omit<PeriodeBeta, "joursRestants" | "active">), joursRestants: j, active: j > 0 };
});

export const reglagesPlateforme = cache(async (): Promise<ReglagesPlateforme> => {
  const { data } = await createAdminClient()
    .from("plateforme_reglages")
    .select("beta_places_total, beta_offre_page, beta_duree_page_jours, beta_candidatures_ouvertes, fondateur_remise_pct, fondateur_remise_mois")
    .maybeSingle();
  return (data as ReglagesPlateforme | null) ?? {
    beta_places_total: 0, beta_offre_page: "pro", beta_duree_page_jours: 30,
    beta_candidatures_ouvertes: false, fondateur_remise_pct: 0, fondateur_remise_mois: 0,
  };
});

/** Remise fondateur applicable à cet atelier : coupon Stripe configuré ET période bêta accordée. */
export async function couponFondateur(atelierId: string): Promise<string | null> {
  const coupon = process.env.STRIPE_COUPON_FONDATEUR;
  if (!coupon) return null;
  const { data } = await createAdminClient().from("beta_acces").select("fondateur").eq("atelier_id", atelierId).maybeSingle();
  return data?.fondateur ? coupon : null;
}

/**
 * Accès à l'espace administrateur : décidé par la base (table plateforme_admins,
 * modifiable seulement en SQL), jamais par une donnée envoyée par le navigateur.
 * Répond 404 pour ne pas révéler l'existence de l'espace.
 */
export const exigerAdmin = cache(async () => {
  const { supabase, user } = await exigerUtilisateur();
  const { data: ok, error } = await supabase.rpc("est_admin");
  if (error || ok !== true) notFound();
  return { supabase, user };
});
