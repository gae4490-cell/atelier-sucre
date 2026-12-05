"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { emailValide, nettoyer } from "@/lib/validation";

export type EtatCandidature = {
  erreur?: string;
  succes?: string;
  valeurs?: Record<string, string>;
} | null;

export async function candidater(_: EtatCandidature, fd: FormData): Promise<EtatCandidature> {
  const valeurs = {
    prenom: nettoyer(fd.get("prenom"), 60),
    email: nettoyer(fd.get("email"), 254).toLowerCase(),
    ville: nettoyer(fd.get("ville"), 80),
    instagram: nettoyer(fd.get("instagram"), 60).replace(/^@/, ""),
    activite: nettoyer(fd.get("activite"), 300),
    message: nettoyer(fd.get("message"), 1500, true),
  };
  // Champ piège invisible : rempli seulement par les robots.
  if (String(fd.get("site_web") ?? "")) return { succes: "Merci, votre candidature est enregistrée." };
  if (!valeurs.prenom) return { erreur: "Indiquez votre prénom.", valeurs };
  if (!emailValide(valeurs.email)) return { erreur: "Cette adresse e-mail semble incorrecte.", valeurs };
  if (fd.get("accord") !== "on") return { erreur: "Acceptez d'être recontacté(e) au sujet de la bêta.", valeurs };

  const admin = createAdminClient();
  const { data: reglages } = await admin.from("plateforme_reglages").select("beta_candidatures_ouvertes").maybeSingle();
  if (!reglages?.beta_candidatures_ouvertes) return { erreur: "Les candidatures sont fermées pour le moment.", valeurs };

  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "inconnue").trim();
  const ipHash = createHash("sha256").update(env.rateLimitSalt + ip).digest("hex").slice(0, 32);
  const { data: ok } = await admin.rpc("consommer_quota", { p_cle: `beta:ip:${ipHash}`, p_max: 5, p_fenetre_secondes: 3600 });
  if (ok === false) return { erreur: "Trop d'envois depuis cet appareil. Réessayez dans une heure.", valeurs };

  const { error } = await admin.from("beta_candidatures").insert({
    prenom: valeurs.prenom,
    email: valeurs.email,
    ville: valeurs.ville || null,
    instagram: valeurs.instagram || null,
    activite: valeurs.activite || null,
    message: valeurs.message || null,
  });
  // Même réponse si l'adresse a déjà candidaté : on ne révèle pas qui s'est inscrit.
  if (error && error.code !== "23505") return { erreur: "L'envoi n'a pas abouti. Réessayez dans un instant.", valeurs };
  return { succes: "Merci ! Votre candidature est enregistrée. Si elle est retenue, vous recevrez votre code d'invitation par e-mail." };
}
