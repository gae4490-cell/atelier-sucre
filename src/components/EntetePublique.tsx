import Link from "next/link";
import { IcoGateau, IcoMenu, IcoUtilisateur } from "./icones";

type Actif = "accueil" | "patissiers" | "decouvrir" | "tarifs";

const LIENS: { href: string; libelle: string; id?: Actif }[] = [
  { href: "/", libelle: "Accueil", id: "accueil" },
  { href: "/patissiers", libelle: "Pâtissiers", id: "patissiers" },
  { href: "/decouvrir", libelle: "Créations", id: "decouvrir" },
  { href: "/#comment-ca-marche", libelle: "Comment ça marche" },
  { href: "/tarifs", libelle: "Offres pros", id: "tarifs" },
];

/** En-tête du site public. Menu mobile sans JavaScript (<details>), refermé à chaque page. */
export function EntetePublique({ actif }: { actif?: Actif }) {
  return (
    <header className="entete-site">
      <div className="conteneur entete-public">
        <Link href="/" className="logo-marque" aria-label="Atelier Sucré, accueil">
          <IcoGateau taille={32} /> <span>Atelier Sucré</span>
        </Link>
        <nav className="nav-publique" aria-label="Navigation principale">
          {LIENS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.id && l.id === actif ? "page" : undefined}>{l.libelle}</Link>
          ))}
        </nav>
        <div className="entete-actions">
          <Link href="/connexion" className="btn btn-fantome btn-petit masque-mobile"><IcoUtilisateur taille={18} /> Se connecter</Link>
          <Link href="/inscription" className="btn btn-rose-vif btn-petit masque-mobile">Devenir partenaire</Link>
          <details className="menu-mobile">
            <summary className="btn btn-icone" aria-label="Ouvrir le menu"><IcoMenu taille={24} /></summary>
            <div className="menu-mobile-panneau">
              {LIENS.map((l) => (
                <Link key={l.href} href={l.href} aria-current={l.id && l.id === actif ? "page" : undefined}>{l.libelle}</Link>
              ))}
              <hr />
              <Link href="/connexion">Espace pâtissier · Se connecter</Link>
              <Link href="/inscription" className="btn btn-primaire">Devenir pâtissier partenaire</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
