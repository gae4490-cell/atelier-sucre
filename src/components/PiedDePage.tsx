import Link from "next/link";
import { IcoGateau } from "./icones";

export function PiedDePage() {
  return (
    <footer className="pied-site">
      <div className="conteneur pied-grille">
        <div>
          <span className="logo-marque"><IcoGateau taille={30} /> Atelier Sucré</span>
          <p>La plateforme qui met en relation les particuliers et les pâtissiers artisans pour des créations sur mesure.</p>
        </div>
        <nav aria-label="Découvrir">
          <h2>Découvrir</h2>
          <Link href="/patissiers">Trouver un pâtissier</Link>
          <Link href="/decouvrir">Toutes les créations</Link>
          <Link href="/#comment-ca-marche">Comment ça marche</Link>
          <Link href="/#faq">Questions fréquentes</Link>
        </nav>
        <nav aria-label="Pâtissiers">
          <h2>Pâtissiers</h2>
          <Link href="/inscription">Devenir partenaire</Link>
          <Link href="/tarifs">Offres professionnelles</Link>
          <Link href="/beta">Programme bêta</Link>
          <Link href="/connexion">Espace pâtissier</Link>
        </nav>
        <nav aria-label="Informations légales">
          <h2>Légal</h2>
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/cgu">Conditions d&apos;utilisation</Link>
          <Link href="/cgv">Conditions de vente</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/annulation-remboursement">Annulation et remboursement</Link>
          <Link href="/signalement">Signaler un contenu</Link>
        </nav>
      </div>
      <div className="conteneur pied-bas">
        <span>© {new Date().getFullYear()} Atelier Sucré · version pilote</span>
        <Link href="/credits-photos">Crédits photos</Link>
      </div>
    </footer>
  );
}
