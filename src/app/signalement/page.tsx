import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Signaler un contenu" };

export default function Page() {
  return (
    <PageLegale
      titre="Signaler un contenu"
      maj="4 décembre 2026"
      intro="Vous pensez qu'une vitrine, une photo ou une publication est illicite, trompeuse ou utilise vos photos sans autorisation ? Signalez-la."
      sections={[
        { titre: "Comment signaler", paragraphes: [
          "Envoyez un e-mail à [À COMPLÉTER : adresse de signalement] en indiquant : le lien de la page concernée, la raison du signalement, et si vous êtes titulaire des droits, la preuve de vos droits.",
          "Chaque signalement est examiné ; le contenu peut être retiré et le compte suspendu.",
        ] },
        { titre: "À savoir", paragraphes: [
          "Un formulaire de signalement intégré et un espace de modération sont prévus dans une prochaine version.",
        ] },
      ]}
    />
  );
}
