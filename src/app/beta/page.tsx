import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EntetePublique } from "@/components/EntetePublique";
import { PiedDePage } from "@/components/PiedDePage";
import { createPublicClient } from "@/lib/supabase/public";
import { OFFRES } from "@/lib/offres";
import {
  IcoBoutique, IcoCadeau, IcoCalendrier, IcoCarte, IcoCheck, IcoChevronBas, IcoDocument, IcoEtincelle, IcoMail,
} from "@/components/icones";
import { FormulaireCandidature } from "./Formulaire";

export const metadata: Metadata = {
  title: "Programme bêta pour les pâtissiers",
  description: "Rejoignez la bêta privée d'Atelier Sucré : votre vitrine, vos demandes de devis, vos acomptes et votre calendrier, offerts pendant la période de test.",
  alternates: { canonical: "/beta" },
};

// Le nombre de places est relu toutes les minutes.
export const revalidate = 60;

// Uniquement des fonctionnalités qui existent aujourd'hui dans l'application.
const FONCTIONS = [
  { icone: <IcoBoutique />, titre: "Votre vitrine", texte: "Une page à votre nom avec vos créations, à mettre dans votre bio Instagram." },
  { icone: <IcoMail />, titre: "Demandes de devis", texte: "Un formulaire complet avec photo d'inspiration, et une alerte à chaque demande." },
  { icone: <IcoDocument />, titre: "Devis et acomptes", texte: "Envoyez un devis par lien privé ; le client l'accepte et paie l'acompte en ligne." },
  { icone: <IcoCalendrier />, titre: "Calendrier", texte: "Retraits, livraisons et dates indisponibles au même endroit." },
  { icone: <IcoEtincelle />, titre: "Ventes flash", texte: "Box et précommandes avec stock, créneaux de retrait et paiement." },
  { icone: <IcoCarte />, titre: "Soldes suivis", texte: "Liens de paiement du solde et suivi de ce qui reste à encaisser." },
];

async function lireBeta() {
  try {
    const supabase = createPublicClient();
    const [{ data: places, error: e1 }, { data: reglages, error: e2 }] = await Promise.all([
      supabase.rpc("places_beta_restantes"),
      supabase.from("plateforme_reglages").select("beta_offre_page, beta_duree_page_jours, beta_candidatures_ouvertes, fondateur_remise_pct, fondateur_remise_mois").maybeSingle(),
    ]);
    if (e1 || e2 || !reglages) return null;
    return { places: Number(places ?? 0), ...reglages };
  } catch {
    return null;
  }
}

export default async function PageBeta() {
  const beta = await lireBeta();
  const offre = OFFRES.find((o) => o.id === (beta?.beta_offre_page ?? "pro"));
  const duree = beta?.beta_duree_page_jours ?? 30;
  const complet = beta !== null && beta.places <= 0;
  const ouvert = !!beta?.beta_candidatures_ouvertes && !complet;

  const FAQ = [
    { q: "Dois-je donner ma carte bancaire ?", r: "Non. La période offerte s'active avec un code d'invitation, sans carte bancaire." },
    { q: "Que se passe-t-il à la fin de la période offerte ?", r: "Rien n'est prélevé. Vous recevez des rappels 7, 3 et 1 jour avant la fin. Sans abonnement, votre compte repasse à l'offre Gratuit : vos données, vos publications et vos commandes sont conservées." },
    { q: "Puis-je souscrire avant la fin ?", r: "Oui, depuis votre espace. Le premier prélèvement n'a lieu qu'à la fin de votre période offerte." },
    ...(beta && beta.fondateur_remise_pct > 0
      ? [{ q: "Qu'est-ce que l'offre fondateur ?", r: `Les bêta-testeurs bénéficient de −${beta.fondateur_remise_pct} % pendant ${beta.fondateur_remise_mois} mois sur leur abonnement, s'ils décident de s'abonner.` }]
      : []),
    { q: "Comment sont choisis les bêta-testeurs ?", r: "Chaque candidature est lue. Si elle est retenue, vous recevez par e-mail un code personnel à saisir à l'inscription." },
    { q: "Qu'attendez-vous de moi ?", r: "D'utiliser Atelier Sucré avec de vraies commandes et de nous signaler les bugs et vos idées depuis le formulaire « Retours et bugs » de votre espace." },
  ];

  return (
    <>
      <EntetePublique />
      <main>
        <section className="conteneur section">
          <div className="bandeau-pro bandeau-beta">
            <div className="bandeau-pro-photo">
              <Image src="/images/photos/layer.webp" alt="Layer cake aux fraises" fill priority sizes="(max-width: 900px) 100vw, 45vw" style={{ objectFit: "cover" }} />
            </div>
            <div className="bandeau-pro-texte">
              <p className="surtitre">Bêta privée · Pâtissiers</p>
              <h1 style={{ fontSize: "clamp(2rem, 4.6vw, 3rem)", lineHeight: 1.08 }}>Testez Atelier Sucré avant tout le monde</h1>
              <p className="hero-texte" style={{ marginBottom: 18 }}>
                L&apos;offre {offre?.nom ?? "Pro"} offerte pendant {duree} jours, sans carte bancaire, pour gérer vos demandes, devis, acomptes et retraits.
              </p>
              {beta && (
                <p className="places-beta" aria-live="polite">
                  {complet ? (
                    <strong>Toutes les places sont attribuées</strong>
                  ) : (
                    <><strong>{beta.places}</strong> place{beta.places > 1 ? "s" : ""} restante{beta.places > 1 ? "s" : ""}</>
                  )}
                </p>
              )}
              <div className="rangee">
                <a href="#candidature" className="btn btn-primaire"><IcoCadeau /> Je candidate</a>
                <Link href="/inscription" className="btn btn-fantome">J&apos;ai déjà un code</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="conteneur section">
          <h2 className="centre titre-souligne">Ce que vous pourrez tester</h2>
          <div className="fonctions-beta">
            {FONCTIONS.map((f) => (
              <article key={f.titre} className="carte">
                <span className="rond-icone" style={{ width: 56, height: 56, margin: "0 0 10px" }}>{f.icone}</span>
                <h3 style={{ margin: "0 0 6px", fontSize: "1.15rem" }}>{f.titre}</h3>
                <p className="doux petit" style={{ margin: 0 }}>{f.texte}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="candidature" className="conteneur section" style={{ maxWidth: 860 }}>
          <div className="grille-fiche">
            <div className="carte">
              <h2 style={{ marginTop: 0 }}>Candidater</h2>
              <FormulaireCandidature ouvert={ouvert} />
            </div>
            <aside className="carte-rose">
              <h3 style={{ marginTop: 0 }}>Pendant la bêta</h3>
              <ul className="liste-check">
                {[
                  `Offre ${offre?.nom ?? "Pro"} pendant ${duree} jours`,
                  "Aucune carte bancaire demandée",
                  "Aucun prélèvement automatique à la fin",
                  "Vos données conservées quoi qu'il arrive",
                  ...(beta && beta.fondateur_remise_pct > 0 ? [`Offre fondateur : −${beta.fondateur_remise_pct} % pendant ${beta.fondateur_remise_mois} mois`] : []),
                ].map((t) => <li key={t}><IcoCheck taille={18} /> {t}</li>)}
              </ul>
            </aside>
          </div>
        </section>

        <section className="conteneur section" style={{ maxWidth: 860, paddingBottom: 56 }}>
          <h2 className="centre titre-souligne">Questions fréquentes</h2>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<IcoChevronBas taille={18} /></summary>
                <p>{f.r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <PiedDePage />
    </>
  );
}
