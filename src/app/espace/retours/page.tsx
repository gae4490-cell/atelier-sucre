import type { Metadata } from "next";
import { exigerAtelier } from "@/lib/atelier";
import { periodeBetaCourante } from "@/lib/beta";
import { IcoBulle } from "@/components/icones";
import { FormulaireRetour } from "./Formulaire";

export const metadata: Metadata = { title: "Retours et bugs" };

export default async function PageRetours({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await exigerAtelier();
  const [beta, sp] = await Promise.all([periodeBetaCourante(), searchParams]);
  return (
    <>
      <h1 className="titre-page"><IcoBulle /> Retours et bugs</h1>
      <div className="grille-fiche">
        <section className="carte">
          <FormulaireRetour page={sp.page ?? ""} />
        </section>
        <aside className="carte-rose">
          <h2 style={{ marginTop: 0, fontSize: "1.25rem" }}>{beta ? "Merci de tester Atelier Sucré" : "Votre avis compte"}</h2>
          <p style={{ margin: "0 0 8px" }}>Pour un bug, indiquez si possible :</p>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>la page concernée ;</li>
            <li>ce que vous avez fait juste avant ;</li>
            <li>ce que vous attendiez et ce qui s&apos;est passé ;</li>
            <li>votre appareil (téléphone, ordinateur).</li>
          </ul>
          <p className="aide">Ne joignez jamais de mot de passe ni de numéro de carte.</p>
        </aside>
      </div>
    </>
  );
}
