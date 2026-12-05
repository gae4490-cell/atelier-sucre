import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Conditions générales d'utilisation" };

export default function Page() {
  return (
    <PageLegale
      titre="Conditions générales d'utilisation"
      maj="4 décembre 2026"
      intro="Les présentes conditions encadrent l'utilisation du site Atelier Sucré par les visiteurs, les clients et les pâtissiers. Éditeur : [À COMPLÉTER : voir Mentions légales]."
      sections={[
        { titre: "1. Objet du service", paragraphes: [
          "Atelier Sucré permet aux pâtissiers de publier une vitrine et des créations, de recevoir des demandes de devis, d'envoyer des devis et d'encaisser des acomptes ou des réservations en ligne. Les clients peuvent consulter les vitrines, envoyer une demande, accepter ou refuser un devis et payer en ligne.",
        ] },
        { titre: "2. Comptes pâtissiers", paragraphes: [
          "L'inscription nécessite une adresse e-mail vérifiée. Le pâtissier est responsable de l'exactitude des informations de sa vitrine, de ses prix, des allergènes et des conditions qu'il affiche, ainsi que du respect des règles d'hygiène et des obligations déclaratives liées à son activité.",
          "Les clients n'ont pas besoin de compte : ils accèdent à leurs devis par un lien privé reçu par e-mail.",
        ] },
        { titre: "3. Contenus publiés", paragraphes: [
          "Il est interdit de publier des contenus illicites, trompeurs, portant atteinte aux droits d'autrui (photos d'autres pâtissiers notamment) ou sans rapport avec la pâtisserie. Tout contenu peut être signalé depuis la page Signaler un contenu ; l'éditeur peut le retirer et suspendre le compte concerné.",
        ] },
        { titre: "4. Disponibilité", paragraphes: [
          "Le service est fourni en version pilote. L'éditeur s'efforce d'en assurer la disponibilité sans pouvoir la garantir.",
        ] },
        { titre: "5. Responsabilité", paragraphes: [
          "Le contrat de vente est conclu entre le client et le pâtissier. Atelier Sucré n'est pas partie à ce contrat et n'est pas responsable de la réalisation des commandes. [À COMPLÉTER : limites de responsabilité validées par un juriste]",
        ] },
        { titre: "6. Droit applicable", paragraphes: [
          "Droit français. [À COMPLÉTER : médiateur de la consommation désigné, obligatoire pour les litiges avec des consommateurs]",
        ] },
      ]}
    />
  );
}
