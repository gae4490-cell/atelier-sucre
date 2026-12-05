import type { Metadata } from "next";
import Link from "next/link";
import { abonnementCourant } from "@/lib/acces";
import { periodeBetaCourante, reglagesPlateforme } from "@/lib/beta";
import { OFFRES } from "@/lib/offres";
import { cheminSur } from "@/lib/navigation";
import { modePaiement } from "@/lib/stripe";
import { formaterDateCourte } from "@/lib/validation";
import { normaliserCode } from "@/lib/beta-calcul";
import { CartesOffres } from "@/components/CartesOffres";
import { IcoCadeau, IcoCarte } from "@/components/icones";
import { BoutonGerer, BoutonOffre, FormulaireCode } from "./Client";

export const metadata: Metadata = { title: "Mon abonnement" };

const NOMS: Record<string, string> = Object.fromEntries(OFFRES.map((o) => [o.id, o.nom]));

function dateLongue(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}

export default async function PageAbonnement({
  searchParams,
}: {
  searchParams: Promise<{ offre?: string; retour?: string; abonnement?: string; change?: string; code?: string }>;
}) {
  const sp = await searchParams;
  const [ab, beta, reglages] = await Promise.all([abonnementCourant(), periodeBetaCourante(), reglagesPlateforme()]);
  const retour = cheminSur(sp.retour, "/espace/abonnement");
  const mode = modePaiement();
  const payant = !!ab.clientStripe && ab.statut !== "annule";
  const remise = beta?.fondateur && reglages.fondateur_remise_pct > 0 && process.env.STRIPE_COUPON_FONDATEUR;

  return (
    <>
      <h1 className="titre-page"><IcoCarte /> Mon abonnement</h1>

      {sp.abonnement === "ok" && <div className="alerte alerte-succes" role="status">Merci ! Votre abonnement est enregistré. Les droits s&apos;appliquent dès la confirmation de Stripe.</div>}
      {sp.abonnement === "annule" && <div className="alerte alerte-info">Paiement annulé : rien n&apos;a été débité.</div>}
      {sp.change === "essentiel" && <div className="alerte alerte-info">Vous êtes passé à l&apos;offre Essentiel. Vos données sont conservées.</div>}
      {mode === "simulation" && <div className="bandeau-apercu" style={{ borderRadius: 14, marginBottom: 16 }}>Mode test sans Stripe : les changements d&apos;offre sont simulés, aucune carte n&apos;est demandée.</div>}

      <section className="grille-2" style={{ marginBottom: 22 }}>
        <article className="carte">
          <p className="doux" style={{ margin: 0 }}>Offre active</p>
          <h2 style={{ margin: "4px 0 8px", fontSize: "1.8rem" }}>{NOMS[ab.offreActive] ?? ab.offreActive}</h2>
          {beta?.active ? (
            <p style={{ margin: 0 }}>Offerte dans le cadre de la bêta, sans carte bancaire.</p>
          ) : payant ? (
            <p style={{ margin: 0 }}>
              Abonnement {ab.statut === "en_retard" ? <span className="badge badge-ambre">paiement en retard</span> : "en cours"}
              {ab.finAcces ? ` · se termine le ${formaterDateCourte(ab.finAcces.slice(0, 10))}` : ""}
            </p>
          ) : (
            <p style={{ margin: 0 }} className="doux">Aucun abonnement payant.</p>
          )}
          {payant && mode === "stripe" && <BoutonGerer />}
        </article>

        {beta ? (
          <article className={`carte ${beta.active ? "carte-beta" : ""}`} aria-label="Période offerte">
            <p className="rangee" style={{ margin: 0, gap: 8 }}><IcoCadeau /> <strong>Programme bêta</strong></p>
            {beta.active ? (
              <>
                <p className="compteur-jours" aria-live="polite">
                  <strong>{beta.joursRestants}</strong> jour{beta.joursRestants > 1 ? "s" : ""} restant{beta.joursRestants > 1 ? "s" : ""}
                </p>
                <p style={{ margin: 0 }}>Offre {NOMS[beta.offre]} offerte jusqu&apos;au <strong>{dateLongue(beta.fin)}</strong>.</p>
                <p className="aide">À cette date, rien ne sera prélevé : votre compte repassera à l&apos;offre Gratuit si vous ne souscrivez pas. Vos données sont conservées.</p>
              </>
            ) : (
              <>
                <p style={{ margin: "8px 0 0" }}>Votre période offerte s&apos;est terminée le <strong>{dateLongue(beta.fin)}</strong>.</p>
                <p className="aide">Vos données sont conservées. Souscrivez à une offre pour retrouver toutes les fonctionnalités.</p>
              </>
            )}
            {remise && (
              <p className="badge badge-rose" style={{ marginTop: 6 }}>
                Offre fondateur : −{reglages.fondateur_remise_pct} % pendant {reglages.fondateur_remise_mois} mois sur votre abonnement
              </p>
            )}
          </article>
        ) : (
          <article className="carte">
            <p className="rangee" style={{ margin: 0, gap: 8 }}><IcoCadeau /> <strong>Vous avez un code d&apos;invitation ?</strong></p>
            <p className="aide">Activez-le ici : l&apos;offre est accordée immédiatement, sans carte bancaire. Une seule période offerte par atelier.</p>
            <FormulaireCode codeInitial={normaliserCode(sp.code) ?? ""} />
          </article>
        )}
      </section>

      <h2 style={{ marginBottom: 6 }}>{beta?.active ? "Souscrire dès maintenant" : "Changer d'offre"}</h2>
      {beta?.active && mode === "stripe" && (
        <p className="aide" style={{ marginTop: 0 }}>Si vous souscrivez pendant votre période offerte, le premier prélèvement n&apos;aura lieu qu&apos;à sa fin, le {dateLongue(beta.fin)}.</p>
      )}
      <CartesOffres
        bouton={(id) => {
          if (id === "gratuit") {
            return ab.offreActive === "gratuit" ? <span className="badge badge-gris centre">Offre actuelle</span> : null;
          }
          if (id !== "essentiel" && id !== "pro") return null;
          const actuelle = ab.offreActive === id && !beta?.active;
          if (actuelle) return <span className="badge badge-vert centre">Offre actuelle</span>;
          return <BoutonOffre offre={id} libelle={`Choisir ${NOMS[id]}`} retour={retour} vedette={id === (sp.offre === "essentiel" ? "essentiel" : "pro")} descente={id === "essentiel" && ab.estPro && !beta?.active} />;
        }}
      />
      <p className="aide centre" style={{ marginTop: 18 }}>
        Une question ou un problème ? <Link href="/espace/retours">Envoyez-nous un retour</Link>.
      </p>
    </>
  );
}
