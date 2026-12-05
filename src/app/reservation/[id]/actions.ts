"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { ouvrirPaiement } from "@/lib/paiements";
import { UUID_RE } from "@/lib/navigation";

/**
 * Reprise du paiement d'une réservation encore mise de côté (paiement annulé ou
 * page fermée). Réutilise le paiement en attente : aucune nouvelle réservation, donc
 * pas de stock bloqué en double.
 */
export async function reprendrePaiement(fd: FormData) {
  const id = String(fd.get("reservation_id") ?? "");
  if (!UUID_RE.test(id)) redirect("/");
  const retour = `/reservation/${id}`;
  const admin = createAdminClient();
  const { data: r } = await admin
    .from("reservations")
    .select("id, statut, expire_le, quantite, email, publication_id")
    .eq("id", id)
    .maybeSingle();
  if (!r || r.statut !== "en_attente" || new Date(r.expire_le).getTime() <= Date.now() + 60_000) redirect(retour);

  const { data: p } = await admin
    .from("paiements")
    .select("id")
    .eq("reservation_id", id)
    .eq("statut", "en_attente")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!p) redirect(retour);

  const { data: pub } = await admin.from("publications").select("titre").eq("id", r.publication_id).single();
  let url: string;
  try {
    url = await ouvrirPaiement({ paiementId: p.id, libelle: `${r.quantite} × ${pub?.titre ?? "Vente flash"}`, email: r.email, retour });
  } catch {
    redirect(`${retour}?erreur=1`);
  }
  redirect(url);
}
