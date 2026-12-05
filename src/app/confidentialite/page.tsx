import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function Page() {
  return (
    <PageLegale
      titre="Politique de confidentialité"
      maj="4 décembre 2026"
      intro="Responsable du traitement : [À COMPLÉTER : éditeur, voir Mentions légales]. Contact pour exercer vos droits : [À COMPLÉTER : adresse e-mail dédiée]."
      sections={[
        { titre: "Données collectées", paragraphes: [[
          "Clients : prénom, e-mail, téléphone, détails de la demande (date, nombre de parts, thème, parfums, budget, message, adresse de livraison le cas échéant) et photo d'inspiration facultative.",
          "Pâtissiers : e-mail de connexion, informations de la vitrine, photos, réglages et historique des demandes, devis et commandes.",
          "Paiements : montants et statuts. Les numéros de carte sont saisis chez Stripe et ne sont jamais transmis ni stockés par Atelier Sucré.",
          "Anti-abus : l'adresse IP est transformée en empreinte irréversible (hachage) pour limiter les envois abusifs ; elle n'est pas conservée en clair.",
        ]] },
        { titre: "Finalités et bases légales", paragraphes: [[
          "Transmettre une demande de devis au pâtissier choisi et gérer la commande (exécution de mesures précontractuelles et du contrat).",
          "Envoyer les e-mails liés à la demande, au devis et au paiement (exécution du contrat).",
          "Sécuriser le service et prévenir les abus (intérêt légitime).",
        ]] },
        { titre: "Destinataires et sous-traitants", paragraphes: [
          "Les données d'une demande ne sont visibles que par le pâtissier concerné (cloisonnement vérifié en base de données). Sous-traitants techniques : Supabase (base de données, fichiers, comptes), Stripe (paiements), Resend (e-mails), [À COMPLÉTER : hébergeur de l'application]. Certains peuvent traiter des données hors de l'Union européenne, avec des garanties appropriées. [À COMPLÉTER : vérifier les régions et clauses]",
        ] },
        { titre: "Durées de conservation", paragraphes: [
          "[À COMPLÉTER : par exemple, demandes sans suite supprimées après 12 mois, commandes conservées le temps des obligations comptables.]",
        ] },
        { titre: "Vos droits", paragraphes: [
          "Vous disposez des droits d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité. Vous pouvez introduire une réclamation auprès de la CNIL (cnil.fr).",
        ] },
      ]}
    />
  );
}
