import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Conditions générales de vente" };

export default function Page() {
  return (
    <PageLegale
      titre="Conditions générales de vente"
      maj="4 décembre 2026"
      intro="Atelier Sucré est une plateforme de mise en relation. Ces conditions s'articulent en deux parties : la vente de gâteaux entre le pâtissier et son client, et les abonnements vendus par Atelier Sucré aux pâtissiers."
      sections={[
        { titre: "Partie A : commandes de pâtisseries", paragraphes: [
          "Vendeur : le pâtissier dont le nom figure sur le devis. Ses coordonnées professionnelles sont disponibles sur sa vitrine ou sur demande.",
          "Prix : le prix total, l'acompte éventuel et le reste à payer sont indiqués sur le devis avant tout paiement. Ils sont fixés par le pâtissier et calculés côté serveur ; aucun frais de service n'est ajouté par Atelier Sucré pendant le pilote.",
          "Formation du contrat : la commande est confirmée lorsque le client accepte le devis et, si un acompte est demandé, lorsque cet acompte est payé.",
          "Paiement : en ligne par carte via Stripe (acompte, solde ou vente flash), ou directement au pâtissier lors du retrait selon ce qu'il propose.",
          "Droit de rétractation : les gâteaux confectionnés selon les spécifications du client ou nettement personnalisés, ainsi que les denrées susceptibles de se détériorer rapidement, ne bénéficient pas du droit de rétractation (article L221-28 du Code de la consommation). [À COMPLÉTER : à faire valider]",
          "Annulation et remboursement : voir la page Annulation et remboursement, ainsi que les conditions propres à chaque pâtissier, indiquées sur son devis.",
        ] },
        { titre: "Partie B : abonnements des pâtissiers", paragraphes: [
          "Les offres et leurs prix sont présentés sur la page Offres pros. L'abonnement est mensuel, sans engagement, payé par carte via Stripe et résiliable à tout moment depuis l'espace Abonnement ; il reste actif jusqu'à la fin de la période payée.",
          "En cas d'échec de paiement, Stripe effectue de nouvelles tentatives ; sans régularisation, le compte repasse sur l'offre gratuite. [À COMPLÉTER : préciser le délai retenu dans vos réglages Stripe]",
          "Éditeur et facturation : [À COMPLÉTER : identité de l'éditeur, mentions de facturation]",
        ] },
      ]}
    />
  );
}
