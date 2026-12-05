"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAtelier } from "@/lib/atelier";
import { abonnementCourant } from "@/lib/acces";
import { changerOffreSimulee } from "@/lib/abonnements";
import { creerPortail, creerSessionAbonnement, modePaiement } from "@/lib/stripe";
import { cheminSur } from "@/lib/navigation";
import { env } from "@/lib/env";
import { couponFondateur, periodeBetaCourante } from "@/lib/beta";
import { messageErreurBeta, normaliserCode } from "@/lib/beta-calcul";
import { createClient } from "@/lib/supabase/server";
import { nettoyer } from "@/lib/validation";

export type EtatAbo = { erreur?: string } | null;

export async function choisirOffre(_: EtatAbo, fd: FormData): Promise<EtatAbo> {
  const { user, atelier } = await exigerAtelier();
  const offre = fd.get("offre") === "pro" ? "pro" : fd.get("offre") === "essentiel" ? "essentiel" : null;
  if (!offre) return { erreur: "Offre indisponible." };
  const retour = cheminSur(fd.get("retour"), "/espace/abonnement");
  const mode = modePaiement();

  if (mode === "simulation") {
    await changerOffreSimulee(atelier.id, offre);
    revalidatePath("/espace", "layout");
    redirect(offre === "pro" ? retour : "/espace/abonnement?change=essentiel");
  }
  if (mode === "indisponible") return { erreur: "La facturation n'est pas encore configurée (clés Stripe manquantes)." };

  const ab = await abonnementCourant();
  if (ab.clientStripe && ab.statut !== "annule") {
    // Abonnement existant : le changement d'offre se fait dans le portail Stripe.
    const portail = await creerPortail(ab.clientStripe, `${env.siteUrl}/espace/abonnement`);
    redirect(portail.url);
  }
  const beta = await periodeBetaCourante();
  let url: string | null;
  try {
    const session = await creerSessionAbonnement({
      coupon: await couponFondateur(atelier.id),
      debutFacturation: beta?.active ? new Date(beta.fin) : null,
      atelierId: atelier.id,
      offre,
      clientId: ab.clientStripe,
      email: user.email,
      urlSucces: `${env.siteUrl}${retour}${retour.includes("?") ? "&" : "?"}abonnement=ok`,
      urlAnnulation: `${env.siteUrl}/espace/abonnement?abonnement=annule`,
    });
    url = session.url;
  } catch (e) {
    return { erreur: e instanceof Error ? e.message : "Stripe est indisponible." };
  }
  if (!url) return { erreur: "Stripe n'a pas renvoyé de page de paiement." };
  redirect(url);
}

export async function gererAbonnement(): Promise<EtatAbo> {
  await exigerAtelier();
  const ab = await abonnementCourant();
  if (!ab.clientStripe) return { erreur: "Aucun abonnement Stripe associé." };
  const portail = await creerPortail(ab.clientStripe, `${env.siteUrl}/espace/abonnement`);
  redirect(portail.url);
}

export type EtatCode = { erreur?: string; succes?: string } | null;

/** Activation d'un code d'invitation : toutes les règles sont vérifiées en base. */
export async function activerCode(_: EtatCode, fd: FormData): Promise<EtatCode> {
  const { supabase } = await exigerAtelier();
  const code = normaliserCode(fd.get("code"));
  if (!code) return { erreur: "Saisissez le code reçu (lettres, chiffres et tirets)." };
  const { data, error } = await supabase.rpc("activer_code_beta", { p_code: code });
  if (error) return { erreur: messageErreurBeta(error.message) };
  const ligne = Array.isArray(data) ? data[0] : data;
  revalidatePath("/espace", "layout");
  const fin = ligne?.fin ? new Date(ligne.fin).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
  return { succes: `Code activé : offre ${String(ligne?.offre ?? "").replace(/^./, (c: string) => c.toUpperCase())} offerte jusqu'au ${fin}. Aucune carte bancaire n'est demandée.` };
}

export type EtatRetour = { erreur?: string; succes?: string } | null;

export async function envoyerRetour(_: EtatRetour, fd: FormData): Promise<EtatRetour> {
  const { user, atelier } = await exigerAtelier();
  const type = ["bug", "suggestion", "question", "autre"].includes(String(fd.get("type"))) ? String(fd.get("type")) : "autre";
  const message = nettoyer(fd.get("message"), 3000, true);
  if (message.length < 5) return { erreur: "Décrivez le problème ou votre idée en quelques mots." };
  const page = nettoyer(fd.get("page"), 300) || null;
  const supabase = await createClient();
  const { error } = await supabase.from("retours").insert({ atelier_id: atelier.id, user_id: user.id, type, message, page });
  if (error) return { erreur: "L'envoi n'a pas abouti. Réessayez." };
  return { succes: "Merci ! Votre retour a bien été transmis à l'équipe Atelier Sucré." };
}
