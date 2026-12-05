import type { Metadata } from "next";
import Link from "next/link";
import { exigerAdmin } from "@/lib/beta";
import { createAdminClient } from "@/lib/supabase/admin";
import { formaterEuros } from "@/lib/argent";
import { OFFRES } from "@/lib/offres";

export const metadata: Metadata = { title: "Tableau de bord" };

/** Chiffres lus directement en base : aucune valeur estimée ni inventée. */
export default async function TableauAdmin() {
  await exigerAdmin();
  const admin = createAdminClient();
  const il30j = new Date(Date.now() - 30 * 86400_000).toISOString();
  const compte = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);

  const [ateliers, publies, nouveaux30, commandes30, demandes30, echoues30, candidatures, retours, abonnements, payes30] = await Promise.all([
    compte(admin.from("ateliers").select("id", { count: "exact", head: true })),
    compte(admin.from("ateliers").select("id", { count: "exact", head: true }).eq("publie", true)),
    compte(admin.from("ateliers").select("id", { count: "exact", head: true }).gte("created_at", il30j)),
    compte(admin.from("commandes").select("id", { count: "exact", head: true }).gte("created_at", il30j)),
    compte(admin.from("demandes").select("id", { count: "exact", head: true }).gte("created_at", il30j)),
    compte(admin.from("paiements").select("id", { count: "exact", head: true }).eq("statut", "echoue").gte("created_at", il30j)),
    compte(admin.from("beta_candidatures").select("id", { count: "exact", head: true }).eq("statut", "nouvelle")),
    compte(admin.from("retours").select("id", { count: "exact", head: true }).eq("statut", "nouveau")),
    admin.from("abonnements").select("offre, statut, fin_acces, stripe_subscription_id"),
    admin.from("paiements").select("montant_cents").eq("statut", "paye").gte("created_at", il30j).limit(10000),
  ]);

  const maintenant = Date.now();
  const actifs = (abonnements.data ?? []).filter(
    (a) => a.offre !== "gratuit" && ["actif", "essai", "en_retard", "simule"].includes(a.statut) && (!a.fin_acces || new Date(a.fin_acces).getTime() > maintenant),
  );
  const parOffre = OFFRES.map((o) => ({
    nom: o.nom,
    payants: actifs.filter((a) => a.offre === o.id && a.stripe_subscription_id).length,
    offerts: actifs.filter((a) => a.offre === o.id && !a.stripe_subscription_id).length,
  }));
  const volume = (payes30.data ?? []).reduce((s, p) => s + p.montant_cents, 0);

  const stats = [
    { valeur: ateliers, libelle: "Ateliers inscrits" },
    { valeur: publies, libelle: "Vitrines publiées" },
    { valeur: nouveaux30, libelle: "Nouveaux ateliers (30 j)" },
    { valeur: demandes30, libelle: "Demandes de devis (30 j)" },
    { valeur: commandes30, libelle: "Commandes (30 j)" },
    { valeur: formaterEuros(volume), libelle: "Paiements clients encaissés (30 j)" },
    { valeur: echoues30, libelle: "Paiements échoués (30 j)" },
    { valeur: actifs.filter((a) => a.stripe_subscription_id).length, libelle: "Abonnements payants actifs" },
  ];

  return (
    <>
      <h1 className="titre-page">Tableau de bord</h1>
      <p className="doux" style={{ marginTop: -8 }}>Données réelles de la plateforme. Les revenus d&apos;abonnement détaillés sont consultables dans Stripe.</p>
      <section className="grille-stats grille-stats-4">
        {stats.map((s) => (
          <div key={s.libelle} className="stat"><div className="valeur">{s.valeur}</div><div className="libelle">{s.libelle}</div></div>
        ))}
      </section>

      <div className="grille-2">
        <section className="carte">
          <h2 style={{ marginTop: 0, fontSize: "1.3rem" }}>Répartition des offres actives</h2>
          <div className="pile" style={{ gap: 8 }}>
            {parOffre.filter((o) => o.nom !== "Gratuit").map((o) => (
              <div key={o.nom} className="rangee espace-entre">
                <strong>{o.nom}</strong>
                <span className="doux">{o.payants} payant{o.payants > 1 ? "s" : ""} · {o.offerts} offert{o.offerts > 1 ? "s" : ""}</span>
              </div>
            ))}
            <div className="rangee espace-entre"><strong>Gratuit</strong><span className="doux">{Math.max(0, ateliers - actifs.length)}</span></div>
          </div>
        </section>
        <section className="carte">
          <h2 style={{ marginTop: 0, fontSize: "1.3rem" }}>À traiter</h2>
          <div className="pile" style={{ gap: 8 }}>
            <Link href="/admin/beta/candidatures" className="rangee espace-entre">Candidatures bêta en attente <span className="badge badge-rose">{candidatures}</span></Link>
            <Link href="/admin/retours" className="rangee espace-entre">Retours et bugs non lus <span className="badge badge-rose">{retours}</span></Link>
            <Link href="/admin/beta" className="rangee espace-entre">Bêta-testeurs et conversions <span aria-hidden="true">›</span></Link>
          </div>
        </section>
      </div>
    </>
  );
}
