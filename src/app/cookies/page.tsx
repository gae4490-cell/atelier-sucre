import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Cookies" };

export default function Page() {
  return (
    <PageLegale
      titre="Politique de cookies"
      maj="4 décembre 2026"
      sections={[
        { titre: "Ce que le site utilise", paragraphes: [[
          "Cookies de session de l'espace pâtissier (Supabase) : indispensables pour rester connecté. Ils ne sont déposés qu'après connexion.",
          "Stockage de session du navigateur sur le formulaire de demande : conserve votre saisie si la page est rechargée ; effacé à l'envoi ou à la fermeture de l'onglet.",
          "Stripe, uniquement sur sa page de paiement : cookies nécessaires à la sécurité du paiement et à la lutte contre la fraude.",
        ]] },
        { titre: "Ce que le site n'utilise pas", paragraphes: [
          "Aucun cookie publicitaire ni outil de mesure d'audience tiers n'est installé. Les cookies ci-dessus étant strictement nécessaires, aucun bandeau de consentement n'est requis. Si un outil d'audience est ajouté plus tard, un recueil du consentement devra être mis en place.",
        ] },
      ]}
    />
  );
}
