import type { Metadata } from "next";
import { EntetePublique } from "@/components/EntetePublique";
import { PiedDePage } from "@/components/PiedDePage";
import { CartesOffres } from "@/components/CartesOffres";
import { OFFRES } from "@/lib/offres";
import { IcoCheck } from "@/components/icones";

// Comparatif : uniquement des limites réellement appliquées par le serveur
// (quota de demandes dans l'API, publication unique en gratuit, fonctions Pro en base).
const LIGNES: { libelle: string; valeurs: Record<string, string | boolean> }[] = [
  { libelle: "Vitrine publique et lien Instagram", valeurs: { gratuit: true, essentiel: true, pro: true, atelier: true } },
  { libelle: "Nouvelles demandes de devis par mois", valeurs: { gratuit: "5", essentiel: "30", pro: "Illimitées", atelier: "Illimitées" } },
  { libelle: "Gâteaux publiés", valeurs: { gratuit: "1", essentiel: "Illimités", pro: "Illimités", atelier: "Illimités" } },
  { libelle: "Alertes e-mail et dans l'application", valeurs: { gratuit: true, essentiel: true, pro: true, atelier: true } },
  { libelle: "Devis avec acompte payé en ligne", valeurs: { gratuit: false, essentiel: false, pro: true, atelier: true } },
  { libelle: "Ventes flash (stock, créneaux, paiement)", valeurs: { gratuit: false, essentiel: false, pro: true, atelier: true } },
  { libelle: "Calendrier des retraits et dates bloquées", valeurs: { gratuit: false, essentiel: false, pro: true, atelier: true } },
  { libelle: "Comptes d'équipe", valeurs: { gratuit: "1", essentiel: "1", pro: "1", atelier: "Jusqu'à 5 (à venir)" } },
];

export const metadata: Metadata = { title: "Offres pour les pâtissiers", description: "Les offres Atelier Sucré pour les pâtissiers : démarrage gratuit, puis Essentiel ou Pro, sans engagement.", alternates: { canonical: "/tarifs" } };

export default function Tarifs() {
  return (
    <>
      <EntetePublique actif="tarifs" />
      <main className="conteneur" style={{ paddingBottom: 40 }}>
        <h1 className="centre" style={{ marginTop: 20 }}>Choisissez votre offre</h1>
        <p className="centre doux" style={{ maxWidth: 560, margin: "0 auto 40px" }}>
          Tarifs de lancement indicatifs, sans engagement. Votre abonnement est distinct des paiements de vos clients, qui vous règlent leurs gâteaux.
        </p>
        <CartesOffres cta={(id) => ({ href: `/inscription?offre=${id}`, libelle: id === "gratuit" ? "Commencer gratuitement" : `Choisir ${OFFRES.find((o) => o.id === id)?.nom ?? id}` })} />

        <h2 className="centre titre-souligne" style={{ marginTop: 56 }}>Comparatif détaillé</h2>
        <div className="tableau-defilant">
          <table className="comparatif">
            <thead>
              <tr><th scope="col">Fonctionnalité</th>{OFFRES.map((o) => <th key={o.id} scope="col">{o.nom}</th>)}</tr>
            </thead>
            <tbody>
              {LIGNES.map((l) => (
                <tr key={l.libelle}>
                  <th scope="row">{l.libelle}</th>
                  {OFFRES.map((o) => {
                    const v = l.valeurs[o.id];
                    return <td key={o.id}>{v === true ? <><IcoCheck taille={18} /><span className="visuellement-cache">Inclus</span></> : v === false ? <span aria-label="Non inclus">—</span> : v}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="centre petit doux" style={{ marginTop: 18 }}>
          Sans engagement : changement d&apos;offre et résiliation depuis votre espace Abonnement, l&apos;accès reste actif jusqu&apos;à la fin de la période payée.
        </p>
      </main>
      <PiedDePage />
    </>
  );
}
