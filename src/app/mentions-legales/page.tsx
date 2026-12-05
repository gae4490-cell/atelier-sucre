import type { Metadata } from "next";
import { PageLegale } from "@/components/PageLegale";

export const metadata: Metadata = { title: "Mentions légales" };

export default function Page() {
  return (
    <PageLegale
      titre="Mentions légales"
      maj="4 décembre 2026"
      sections={[
        { titre: "Éditeur du site", paragraphes: [[
          "Raison sociale ou nom : [À COMPLÉTER]",
          "Forme juridique et capital : [À COMPLÉTER]",
          "Adresse du siège : [À COMPLÉTER]",
          "SIREN / RCS : [À COMPLÉTER]",
          "N° de TVA intracommunautaire : [À COMPLÉTER le cas échéant]",
          "Directeur ou directrice de la publication : [À COMPLÉTER]",
          "Contact : [À COMPLÉTER : adresse e-mail de contact]",
        ]] },
        { titre: "Hébergement", paragraphes: [
          "Application : [À COMPLÉTER : hébergeur retenu (Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis, ou Netlify, Inc., selon votre choix)].",
          "Base de données et fichiers : Supabase Inc. (région d'hébergement : [À COMPLÉTER : région choisie pour votre projet Supabase]).",
        ] },
        { titre: "Rôle de la plateforme", paragraphes: [
          "Atelier Sucré met en relation des particuliers et des pâtissiers indépendants. Chaque pâtissier est seul vendeur de ses créations : il fixe ses prix, ses conditions et réalise les commandes.",
        ] },
        { titre: "Propriété intellectuelle", paragraphes: [
          "Les photos publiées par les pâtissiers restent leur propriété. Les photos d'illustration du site sont utilisées selon leurs licences, détaillées sur la page Crédits photos.",
        ] },
      ]}
    />
  );
}
