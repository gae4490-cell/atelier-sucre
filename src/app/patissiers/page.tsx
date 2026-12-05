import type { Metadata } from "next";
import Link from "next/link";
import { EntetePublique } from "@/components/EntetePublique";
import { PiedDePage } from "@/components/PiedDePage";
import { CartePatissier } from "@/components/CartePatissier";
import { categorieValide, chercherPatissiers, nettoyerVille } from "@/lib/annuaire";
import { CATEGORIES_ACCUEIL } from "@/lib/categories-vitrine";
import { IcoChevronBas, IcoEpingle, IcoGateau, IcoRecherche } from "@/components/icones";

type Props = { searchParams: Promise<{ ville?: string; categorie?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const ville = nettoyerVille(sp.ville);
  const categorie = categorieValide(sp.categorie);
  const titre = ["Pâtissiers", categorie && `· ${categorie}`, ville && `à ${ville}`].filter(Boolean).join(" ");
  return {
    title: titre,
    description: `Trouvez un pâtissier artisan${ville ? ` à ${ville}` : " près de chez vous"} et demandez un devis pour votre gâteau sur mesure.`,
    // Les combinaisons filtrées ne sont pas indexées : pas de pages pauvres en contenu.
    robots: ville || categorie ? { index: false, follow: true } : undefined,
    alternates: { canonical: "/patissiers" },
  };
}

export default async function Patissiers({ searchParams }: Props) {
  const sp = await searchParams;
  const ville = nettoyerVille(sp.ville);
  const categorie = categorieValide(sp.categorie);
  const resultats = await chercherPatissiers({ ville, categorie, limite: 48 });

  return (
    <>
      <EntetePublique actif="patissiers" />
      <main className="conteneur" style={{ paddingBottom: 48 }}>
        <h1 style={{ marginTop: 18 }}>Trouver un pâtissier</h1>
        <p className="doux" style={{ marginTop: -6 }}>Des ateliers artisans qui réalisent des créations sur mesure.</p>

        <form className="recherche recherche-page" method="get" role="search">
          <label className="recherche-champ">
            <IcoEpingle />
            <span className="visuellement-cache">Ville</span>
            <input name="ville" defaultValue={ville} placeholder="Votre ville" autoComplete="address-level2" maxLength={80} />
          </label>
          <label className="recherche-champ">
            <IcoGateau />
            <span className="visuellement-cache">Spécialité</span>
            <select name="categorie" defaultValue={categorie}>
              <option value="">Toutes les spécialités</option>
              {CATEGORIES_ACCUEIL.map((c) => <option key={c.categorie} value={c.categorie}>{c.libelle}</option>)}
            </select>
            <IcoChevronBas taille={16} />
          </label>
          <button className="btn btn-primaire" type="submit"><IcoRecherche /> <span>Rechercher</span></button>
        </form>

        <p className="petit doux" role="status" style={{ margin: "14px 0" }}>
          {resultats.length === 0 ? "Aucun atelier" : `${resultats.length} atelier${resultats.length > 1 ? "s" : ""}`}
          {ville && <> à « {ville} »</>}{categorie && <> · {categorie}</>}
          {(ville || categorie) && <> · <Link href="/patissiers">Effacer les filtres</Link></>}
        </p>

        {resultats.length > 0 ? (
          <div className="grille-patissiers">
            {resultats.map((p) => <CartePatissier key={p.id} p={p} />)}
          </div>
        ) : (
          <div className="etat-vide">
            <IcoGateau taille={36} />
            <p style={{ fontWeight: 600, margin: "0 0 4px" }}>Aucun pâtissier ne correspond pour l&apos;instant</p>
            <p className="doux petit" style={{ margin: "0 0 14px" }}>Essayez une ville voisine, retirez un filtre ou parcourez toutes les créations.</p>
            <Link href="/decouvrir" className="btn btn-secondaire btn-petit">Voir toutes les créations</Link>
          </div>
        )}
      </main>
      <PiedDePage />
    </>
  );
}
