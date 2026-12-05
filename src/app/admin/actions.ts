"use server";

import { revalidatePath } from "next/cache";
import { exigerAdmin } from "@/lib/beta";
import { dureeValide, messageErreurBeta, normaliserCode, offreBetaValide } from "@/lib/beta-calcul";
import { createAdminClient } from "@/lib/supabase/admin";
import { envoyerEmail } from "@/lib/email";
import { emailGenerique } from "@/lib/email-templates";
import { env } from "@/lib/env";
import { emailValide, nettoyer } from "@/lib/validation";
import { UUID_RE } from "@/lib/navigation";

// Chaque action revérifie le rôle (exigerAdmin) ET passe par une fonction SQL qui le
// vérifie à nouveau (exiger_admin) et journalise l'opération.

export type EtatAdmin = { erreur?: string; succes?: string; code?: string } | null;

function duree(fd: FormData) {
  return fd.get("duree") === "perso" ? dureeValide(fd.get("duree_perso")) : dureeValide(fd.get("duree"));
}

export async function creerCode(_: EtatAdmin, fd: FormData): Promise<EtatAdmin> {
  const { supabase } = await exigerAdmin();
  const offre = offreBetaValide(fd.get("offre"));
  const jours = duree(fd);
  const max = Number(fd.get("max_utilisations") || 1);
  const email = nettoyer(fd.get("email"), 254).toLowerCase();
  const saisie = nettoyer(fd.get("code"), 40);
  const code = saisie ? normaliserCode(saisie) : null;
  const valideJusqua = nettoyer(fd.get("valide_jusqua"), 10);
  if (!offre) return { erreur: "Choisissez l'offre offerte." };
  if (!jours) return { erreur: "La durée doit être comprise entre 1 et 365 jours." };
  if (!Number.isInteger(max) || max < 1 || max > 10000) return { erreur: "Le nombre d'utilisations doit être compris entre 1 et 10 000." };
  if (email && !emailValide(email)) return { erreur: "L'adresse e-mail associée semble incorrecte." };
  if (saisie && !code) return { erreur: "Le code ne peut contenir que des lettres, des chiffres et des tirets (4 à 40)." };
  if (valideJusqua && !/^\d{4}-\d{2}-\d{2}$/.test(valideJusqua)) return { erreur: "Date limite d'utilisation invalide." };

  const { data, error } = await supabase.rpc("admin_creer_code", {
    p_offre: offre,
    p_jours: jours,
    p_max: max,
    p_email: email || null,
    p_valide_jusqua: valideJusqua ? `${valideJusqua}T23:59:59+01:00` : null,
    p_note: nettoyer(fd.get("note"), 200) || null,
    p_code: code,
  });
  if (error) return { erreur: messageErreurBeta(error.message) };
  revalidatePath("/admin", "layout");
  return { succes: "Code créé.", code: String(data) };
}

export async function basculerCode(fd: FormData) {
  const { supabase } = await exigerAdmin();
  const id = String(fd.get("id") ?? "");
  if (!UUID_RE.test(id)) return;
  await supabase.rpc("admin_activer_code", { p_id: id, p_actif: fd.get("actif") === "1" });
  revalidatePath("/admin", "layout");
}

export async function offrirAcces(_: EtatAdmin, fd: FormData): Promise<EtatAdmin> {
  const { supabase } = await exigerAdmin();
  const offre = offreBetaValide(fd.get("offre"));
  const jours = duree(fd);
  const cible = nettoyer(fd.get("cible"), 254).toLowerCase();
  if (!offre || !jours) return { erreur: "Choisissez l'offre et une durée de 1 à 365 jours." };
  if (!cible) return { erreur: "Indiquez le lien de la vitrine (slug) ou l'e-mail du pâtissier." };

  // Recherche de l'atelier par slug, ou par e-mail de notification.
  const admin = createAdminClient();
  let atelierId: string | null = null;
  if (cible.includes("@")) {
    const { data } = await admin.from("atelier_reglages").select("atelier_id").ilike("email_notifications", cible).limit(2);
    if ((data?.length ?? 0) > 1) return { erreur: "Plusieurs ateliers utilisent cet e-mail : indiquez plutôt le lien de la vitrine." };
    atelierId = data?.[0]?.atelier_id ?? null;
  } else {
    const { data } = await admin.from("ateliers").select("id").eq("slug", cible.replace(/^.*\/p\//, "")).maybeSingle();
    atelierId = data?.id ?? null;
  }
  if (!atelierId) return { erreur: "Aucun atelier trouvé." };

  const { data, error } = await supabase.rpc("admin_offrir", { p_atelier: atelierId, p_offre: offre, p_jours: jours });
  if (error) return { erreur: messageErreurBeta(error.message) };
  revalidatePath("/admin", "layout");
  return { succes: `Accès offert jusqu'au ${new Date(String(data)).toLocaleDateString("fr-FR")}.` };
}

export async function prolongerAcces(_: EtatAdmin, fd: FormData): Promise<EtatAdmin> {
  const { supabase } = await exigerAdmin();
  const id = String(fd.get("atelier_id") ?? "");
  const jours = dureeValide(fd.get("jours"));
  if (!UUID_RE.test(id) || !jours) return { erreur: "Durée invalide (1 à 365 jours)." };
  const { data, error } = await supabase.rpc("admin_prolonger", { p_atelier: id, p_jours: jours });
  if (error) return { erreur: messageErreurBeta(error.message) };
  revalidatePath("/admin", "layout");
  return { succes: `Prolongé jusqu'au ${new Date(String(data)).toLocaleDateString("fr-FR")}.` };
}

export async function reglerBeta(_: EtatAdmin, fd: FormData): Promise<EtatAdmin> {
  const { supabase } = await exigerAdmin();
  const places = Number(fd.get("places"));
  const pct = Number(fd.get("remise_pct"));
  const mois = Number(fd.get("remise_mois"));
  if (![places, pct, mois].every(Number.isInteger) || places < 0 || places > 100000 || pct < 0 || pct > 100 || mois < 0 || mois > 120) {
    return { erreur: "Valeurs invalides." };
  }
  const { error } = await supabase.rpc("admin_regler_beta", {
    p_places: places, p_ouvertes: fd.get("ouvertes") === "on", p_remise_pct: pct, p_remise_mois: mois,
  });
  if (error) return { erreur: messageErreurBeta(error.message) };
  revalidatePath("/admin", "layout");
  revalidatePath("/beta");
  return { succes: "Réglages enregistrés." };
}

export async function accepterCandidature(_: EtatAdmin, fd: FormData): Promise<EtatAdmin> {
  const { supabase } = await exigerAdmin();
  const id = String(fd.get("id") ?? "");
  const offre = offreBetaValide(fd.get("offre"));
  const jours = dureeValide(fd.get("jours"));
  if (!UUID_RE.test(id) || !offre || !jours) return { erreur: "Paramètres invalides." };
  const { data: code, error } = await supabase.rpc("admin_accepter_candidature", { p_id: id, p_offre: offre, p_jours: jours });
  if (error) return { erreur: messageErreurBeta(error.message) };

  const { data: c } = await createAdminClient().from("beta_candidatures").select("prenom, email").eq("id", id).single();
  let envoi = "";
  if (c) {
    const r = await envoyerEmail({
      dedupeKey: `beta-invitation:${id}`,
      type: "beta_invitation",
      atelierId: null,
      demandeId: null,
      to: c.email,
      ...emailGenerique({
        sujet: "Votre invitation à la bêta d'Atelier Sucré",
        titre: `Bienvenue dans la bêta, ${c.prenom} !`,
        paragraphes: [
          `Votre candidature est retenue. Voici votre code personnel : ${code}`,
          `Il vous donne accès à l'offre ${offre.charAt(0).toUpperCase() + offre.slice(1)} pendant ${jours} jours, sans carte bancaire. Rien ne sera prélevé à la fin.`,
          "Le code est réservé à cette adresse e-mail et valable 60 jours.",
        ],
        bouton: { libelle: "Créer mon atelier", url: `${env.siteUrl}/inscription?code=${encodeURIComponent(String(code))}` },
      }),
    });
    envoi = r === "echec" ? " L'e-mail n'a pas pu partir : transmettez le code vous-même." : r === "simule" ? " (e-mail simulé en local)" : " Invitation envoyée par e-mail.";
  }
  revalidatePath("/admin", "layout");
  return { succes: `Candidature acceptée.${envoi}`, code: String(code) };
}

export async function refuserCandidature(fd: FormData) {
  const { supabase } = await exigerAdmin();
  const id = String(fd.get("id") ?? "");
  if (!UUID_RE.test(id)) return;
  await supabase.rpc("admin_refuser_candidature", { p_id: id });
  revalidatePath("/admin", "layout");
}

export async function changerStatutRetour(fd: FormData) {
  const { supabase } = await exigerAdmin();
  const id = String(fd.get("id") ?? "");
  const statut = String(fd.get("statut") ?? "");
  if (!UUID_RE.test(id) || !["nouveau", "en_cours", "traite"].includes(statut)) return;
  await supabase.rpc("admin_traiter_retour", { p_id: id, p_statut: statut });
  revalidatePath("/admin", "layout");
}
