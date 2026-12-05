import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Annulation et remboursement" };

export default function Page() {
  return (
    <PageLegale
      titre="Annulation et remboursement"
      maj="4 décembre 2026"
      sections={[
        { titre: "Avant paiement", paragraphes: [
          "Tant que vous n'avez pas accepté et payé un devis, aucun engagement n'est pris : vous pouvez refuser le devis depuis votre lien privé.",
          "Un paiement abandonné sur la page Stripe n'est jamais débité.",
        ] },
        { titre: "Après paiement d'un acompte", paragraphes: [
          "Les conditions d'annulation sont fixées par chaque pâtissier et figurent dans les modalités de son devis. À défaut de mention, contactez directement le pâtissier. [À COMPLÉTER : règle par défaut de la plateforme, si vous souhaitez en fixer une]",
        ] },
        { titre: "Ventes flash", paragraphes: [
          "Votre box est mise de côté pendant le paiement. Si un paiement arrive alors que la dernière box a déjà été vendue, le pâtissier est prévenu automatiquement et doit vous rembourser intégralement.",
        ] },
        { titre: "Comment est effectué un remboursement", paragraphes: [
          "Les remboursements sont effectués par le pâtissier sur le moyen de paiement utilisé (via Stripe pour les paiements en ligne). Délai d'apparition sur votre compte : généralement 5 à 10 jours ouvrés selon votre banque.",
          "Litige : contactez d'abord le pâtissier ; à défaut, écrivez-nous : [À COMPLÉTER : e-mail de contact].",
        ] },
      ]}
    />
  );
}
