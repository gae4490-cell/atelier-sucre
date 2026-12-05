import type { Metadata } from "next";
import Link from "next/link";
import { exigerAdmin, reglagesPlateforme } from "@/lib/beta";
import { joursRestants, tauxConversion } from "@/lib/beta-calcul";
import { createAdminClient } from "@/lib/supabase/admin";
import { FormOffrir, FormProlonger, FormReglages } from "./Formulaires";

export const metadata: Metadata = { title: "Bêta-testeurs" };

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

export default async function PageBetaAdmin({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  await exigerAdmin();
  const sp = await searchParams;
  const admin = createAdminClient();
  const [{ data: acces }, { data: codes }, reglages, { data: places }] = await Promise.all([
    admin.from("beta_acces").select("atelier_id, offre, debut, fin, source, prolongations, code_id, ateliers(nom, slug), beta_codes(code)").order("fin", { ascending: true }).limit(1000),
    admin.from("beta_codes").select("actif, utilisations, max_utilisations"),
    reglagesPlateforme(),
    admin.rpc("places_beta_restantes"),
  ]);
  const ids = (acces ?? []).map((a) => a.atelier_id);
  const { data: abos } = ids.length
    ? await admin.from("abonnements").select("atelier_id, statut, stripe_subscription_id").in("atelier_id", ids)
    : { data: [] as { atelier_id: string; statut: string; stripe_subscription_id: string | null }[] };
  const converti = new Set((abos ?? []).filter((a) => a.stripe_subscription_id && ["actif", "essai", "en_retard"].includes(a.statut)).map((a) => a.atelier_id));

  const lignes = (acces ?? []).map((a) => {
    const atelier = (Array.isArray(a.ateliers) ? a.ateliers[0] : a.ateliers) as { nom: string; slug: string } | null;
    const code = (Array.isArray(a.beta_codes) ? a.beta_codes[0] : a.beta_codes) as { code: string } | null;
    const j = joursRestants(a.fin);
    return { ...a, atelier, code: code?.code ?? null, jours: j, etat: converti.has(a.atelier_id) ? "converti" : j > 0 ? "actif" : "expire" };
  });
  const filtre = ["actif", "expire", "converti"].includes(sp.filtre ?? "") ? sp.filtre : null;
  const affichees = filtre ? lignes.filter((l) => l.etat === filtre) : lignes;
  const n = (e: string) => lignes.filter((l) => l.etat === e).length;
  const utilisations = (codes ?? []).reduce((s, c) => s + c.utilisations, 0);

  const stats = [
    { v: lignes.length, l: "Bêta-testeurs (total)" },
    { v: n("actif"), l: "Périodes en cours" },
    { v: n("expire"), l: "Périodes terminées sans abonnement" },
    { v: `${tauxConversion(n("converti"), lignes.length)} %`, l: `Conversion en payant (${n("converti")})` },
    { v: (codes ?? []).filter((c) => c.actif).length, l: "Codes actifs" },
    { v: utilisations, l: "Codes utilisés" },
    { v: Number(places ?? 0), l: "Places restantes" },
    { v: reglages.beta_places_total, l: "Places au total" },
  ];

  return (
    <>
      <h1 className="titre-page">Bêta-testeurs</h1>
      <section className="grille-stats grille-stats-4">
        {stats.map((s) => <div key={s.l} className="stat"><div className="valeur">{s.v}</div><div className="libelle">{s.l}</div></div>)}
      </section>

      <nav className="onglets" aria-label="Filtrer">
        {[[null, "Tous"], ["actif", "En cours"], ["expire", "Terminés"], ["converti", "Abonnés"]].map(([f, l]) => (
          <Link key={l} href={f ? `/admin/beta?filtre=${f}` : "/admin/beta"} className="onglet" aria-current={filtre === f ? "true" : undefined}>{l}</Link>
        ))}
      </nav>

      {affichees.length === 0 ? (
        <p className="etat-vide">Aucun bêta-testeur {filtre ? "dans cette catégorie" : "pour le moment"}.</p>
      ) : (
        <div className="liste-admin" style={{ marginBottom: 28 }}>
          {affichees.map((l) => (
            <article key={l.atelier_id} className="ligne-admin">
              <div>
                <div className="titre">{l.atelier?.nom ?? "Atelier supprimé"}</div>
                <div className="meta">
                  {l.atelier?.slug && <Link href={`/p/${l.atelier.slug}`} target="_blank">/p/{l.atelier.slug}</Link>}
                  {" · "}{l.source === "admin" ? "offert directement" : <>code <span className="code-beta">{l.code ?? "—"}</span></>}
                  {l.prolongations > 0 && ` · prolongé ${l.prolongations}×`}
                </div>
              </div>
              <div className="meta">
                <span className={`badge ${l.etat === "converti" ? "badge-vert" : l.etat === "actif" ? "badge-rose" : "badge-gris"}`}>
                  {l.etat === "converti" ? "Abonné" : l.etat === "actif" ? `${l.jours} j restants` : "Terminé"}
                </span>{" "}
                {l.offre} · du {date(l.debut)} au {date(l.fin)}
              </div>
              <div className="actions">{l.etat !== "converti" && <FormProlonger atelierId={l.atelier_id} />}</div>
            </article>
          ))}
        </div>
      )}

      <div className="grille-2">
        <section className="carte">
          <h2 style={{ marginTop: 0, fontSize: "1.3rem" }}>Offrir un abonnement</h2>
          <p className="aide" style={{ marginTop: 0 }}>Sans code, sans carte bancaire. Une seule période offerte par atelier.</p>
          <FormOffrir />
        </section>
        <section className="carte">
          <h2 style={{ marginTop: 0, fontSize: "1.3rem" }}>Réglages du programme</h2>
          <FormReglages valeurs={{ places: reglages.beta_places_total, ouvertes: reglages.beta_candidatures_ouvertes, pct: reglages.fondateur_remise_pct, mois: reglages.fondateur_remise_mois }} />
        </section>
      </div>
    </>
  );
}
