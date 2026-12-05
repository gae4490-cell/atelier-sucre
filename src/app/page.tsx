import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EntetePublique } from "@/components/EntetePublique";
import { PiedDePage } from "@/components/PiedDePage";
import { CartePatissier } from "@/components/CartePatissier";
import { CATEGORIES_ACCUEIL } from "@/lib/categories-vitrine";
import { chercherPatissiers } from "@/lib/annuaire";
import {
  IcoBoutique, IcoBouclier, IcoBulle, IcoCalendrier, IcoCarte, IcoCheck, IcoChevronBas, IcoDocument,
  IcoEpingle, IcoEtincelle, IcoFlecheDroite, IcoGateau, IcoPhoto, IcoPinceau, IcoRecherche, IcoSac, IcoUtilisateur,
} from "@/components/icones";

export const metadata: Metadata = {
  title: { absolute: "Atelier Sucré · Gâteaux sur mesure par des pâtissiers artisans près de chez vous" },
  description:
    "Trouvez un pâtissier artisan près de chez vous, découvrez ses créations et demandez un devis pour votre gâteau d'anniversaire, wedding cake, number cake ou cupcakes.",
  alternates: { canonical: "/" },
};

// Page mise en cache 5 minutes : les pâtissiers affichés restent à jour sans requête à chaque visite.
export const revalidate = 300;

const ETAPES_CLIENTS = [
  { icone: <IcoRecherche />, titre: "Trouvez un pâtissier", texte: "Cherchez par ville ou par spécialité parmi les ateliers publiés." },
  { icone: <IcoPhoto />, titre: "Découvrez ses créations", texte: "Parcourez sa vitrine, ses réalisations et ses prix indicatifs." },
  { icone: <IcoPinceau />, titre: "Personnalisez votre demande", texte: "Date, nombre de parts, thème, parfums, photo d'inspiration." },
  { icone: <IcoDocument />, titre: "Recevez un devis", texte: "Le pâtissier vous envoie un devis détaillé par lien privé." },
  { icone: <IcoCarte />, titre: "Commandez et payez", texte: "Vous acceptez le devis et réglez l'acompte en ligne." },
  { icone: <IcoSac />, titre: "Récupérez votre création", texte: "Au retrait ou en livraison, selon ce que propose l'atelier." },
];

const ETAPES_PROS = [
  { icone: <IcoUtilisateur />, titre: "Créez votre profil", texte: "Inscription en quelques minutes, sans carte bancaire." },
  { icone: <IcoBoutique />, titre: "Présentez vos créations", texte: "Une vitrine à votre nom, un lien à mettre dans votre bio Instagram." },
  { icone: <IcoBulle />, titre: "Recevez des demandes", texte: "Alerte e-mail et dans votre espace, avec la photo d'inspiration." },
  { icone: <IcoDocument />, titre: "Envoyez vos devis", texte: "Prix, acompte, date de validité : le client accepte en un clic." },
  { icone: <IcoCalendrier />, titre: "Gérez vos commandes", texte: "Calendrier, dates bloquées, acomptes et soldes au même endroit." },
  { icone: <IcoEtincelle />, titre: "Développez votre clientèle", texte: "Publications partageables, ventes flash et fil « Découvrir »." },
];

const AVANTAGES = [
  { icone: <IcoGateau />, titre: "Des artisans près de chez vous", texte: "Chaque vitrine est tenue par le pâtissier lui-même." },
  { icone: <IcoPinceau />, titre: "100 % sur mesure", texte: "Vous décrivez votre projet, le pâtissier chiffre votre gâteau." },
  { icone: <IcoDocument />, titre: "Un devis clair avant de payer", texte: "Total, acompte et solde affichés avant tout paiement." },
  { icone: <IcoBouclier />, titre: "Paiement en ligne sécurisé", texte: "Le paiement passe par Stripe : vos données bancaires ne sont jamais stockées par Atelier Sucré." },
];

const FAQ = [
  {
    q: "Comment trouver un pâtissier près de chez moi ?",
    r: "Indiquez votre ville dans la recherche ou parcourez les catégories. Chaque fiche affiche la ville de l'atelier et ses modes de retrait ou de livraison.",
  },
  {
    q: "Comment fonctionne la demande de devis ?",
    r: "Depuis la vitrine d'un pâtissier, remplissez le formulaire (date, nombre de parts, thème, parfums, photo d'inspiration). Le pâtissier reçoit votre demande et vous envoie un devis par e-mail, avec un lien privé pour l'accepter ou le refuser.",
  },
  {
    q: "Le paiement est-il sécurisé ?",
    r: "Les paiements en ligne sont traités par Stripe. Atelier Sucré ne voit ni ne conserve vos numéros de carte.",
  },
  {
    q: "Dois-je tout payer à la commande ?",
    r: "Non : le pâtissier peut demander un acompte. Le montant de l'acompte et le reste à payer sont indiqués sur le devis avant tout paiement.",
  },
  {
    q: "Puis-je annuler ma commande ?",
    r: "Les conditions d'annulation sont fixées par chaque pâtissier et figurent sur son devis. Consultez aussi notre page Annulation et remboursement.",
  },
  {
    q: "Je suis pâtissier : combien ça coûte ?",
    r: "Une offre de découverte gratuite permet de démarrer. Les offres professionnelles sont détaillées sur la page Offres pros.",
  },
];

export default async function Accueil() {
  const patissiers = await chercherPatissiers({ limite: 6 }).catch(() => []);

  return (
    <>
      <EntetePublique actif="accueil" />
      <main>
        {/* ---------- Section principale ---------- */}
        <section className="hero">
          <div className="hero-image">
            <Image src="/images/photos/layer.webp" alt="Layer cake aux fraises et à la crème" fill priority sizes="(max-width: 900px) 100vw, 60vw" style={{ objectFit: "cover" }} />
          </div>
          <div className="conteneur hero-contenu">
            <p className="surtitre">La plateforme des pâtissiers artisans</p>
            <h1>Le gâteau de vos événements, fait par un artisan près de chez vous</h1>
            <p className="hero-texte">
              Anniversaire, mariage, baptême ou simple envie : trouvez un pâtissier, décrivez votre projet et recevez un devis sur mesure.
            </p>
            <form action="/patissiers" method="get" className="recherche" role="search">
              <label className="recherche-champ">
                <IcoEpingle />
                <span className="visuellement-cache">Ville</span>
                <input name="ville" placeholder="Votre ville" autoComplete="address-level2" maxLength={80} />
              </label>
              <label className="recherche-champ">
                <IcoGateau />
                <span className="visuellement-cache">Type de pâtisserie</span>
                <select name="categorie" defaultValue="">
                  <option value="">Toutes les pâtisseries</option>
                  {CATEGORIES_ACCUEIL.map((c) => <option key={c.categorie} value={c.categorie}>{c.libelle}</option>)}
                </select>
                <IcoChevronBas taille={16} />
              </label>
              <button className="btn btn-primaire" type="submit"><IcoRecherche /> <span>Rechercher</span></button>
            </form>
            <div className="rangee hero-actions">
              <Link href="/patissiers" className="btn btn-primaire"><IcoRecherche /> Trouver un pâtissier</Link>
              <Link href="/inscription" className="btn btn-secondaire-rose"><IcoBoutique /> Devenir pâtissier partenaire</Link>
            </div>
          </div>
        </section>

        {/* ---------- Catégories ---------- */}
        <section className="conteneur section">
          <div className="entete-section">
            <div>
              <h2>Explorez nos créations</h2>
              <p className="doux">Trouvez l&apos;inspiration par type de pâtisserie.</p>
            </div>
            <Link href="/decouvrir" className="lien-fleche">Toutes les créations <IcoFlecheDroite taille={18} /></Link>
          </div>
          <div className="categories" role="list">
            {CATEGORIES_ACCUEIL.map((c) => (
              <Link key={c.categorie} href={`/decouvrir?categorie=${encodeURIComponent(c.categorie)}`} className="categorie" role="listitem">
                <span className="categorie-photo">
                  <Image src={c.image} alt="" fill sizes="(max-width: 600px) 40vw, 180px" style={{ objectFit: "cover" }} />
                </span>
                <span className="categorie-nom">{c.libelle}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* ---------- Pâtissiers ---------- */}
        <section className="conteneur section">
          <div className="entete-section">
            <div>
              <h2>Nos pâtissiers à découvrir</h2>
              <p className="doux">Des artisans passionnés qui ont ouvert leur vitrine.</p>
            </div>
            <Link href="/patissiers" className="lien-fleche">Tous les pâtissiers <IcoFlecheDroite taille={18} /></Link>
          </div>
          {patissiers.length > 0 ? (
            <div className="grille-patissiers">
              {patissiers.map((p) => <CartePatissier key={p.id} p={p} />)}
            </div>
          ) : (
            <div className="etat-vide">
              <IcoGateau taille={36} />
              <p style={{ fontWeight: 600, margin: "0 0 4px" }}>Les premières vitrines arrivent</p>
              <p className="doux petit" style={{ margin: "0 0 14px" }}>Vous êtes pâtissier ? Soyez parmi les premiers à apparaître ici.</p>
              <Link href="/inscription" className="btn btn-primaire btn-petit">Créer ma vitrine</Link>
            </div>
          )}
        </section>

        {/* ---------- Comment ça marche ---------- */}
        <section id="comment-ca-marche" className="section section-teintee">
          <div className="conteneur">
            <h2 className="centre titre-souligne">Comment ça marche ?</h2>
            <div className="parcours">
              <article className="parcours-bloc">
                <div className="parcours-photo">
                  <Image src="/images/photos/cupcakes.webp" alt="Cupcakes à la crème rose" fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectFit: "cover" }} />
                  <span className="parcours-etiquette">Pour les clients</span>
                </div>
                <ol className="etapes-liste">
                  {ETAPES_CLIENTS.map((e, i) => (
                    <li key={e.titre}>
                      <span className="etape-icone">{e.icone}<span className="etape-num">{i + 1}</span></span>
                      <span><strong>{e.titre}</strong><span className="doux petit">{e.texte}</span></span>
                    </li>
                  ))}
                </ol>
                <Link href="/patissiers" className="btn btn-primaire">Trouver un pâtissier</Link>
              </article>
              <article className="parcours-bloc">
                <div className="parcours-photo">
                  <Image src="/images/photos/patissier.webp" alt="Une pâtissière décore un gâteau" fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectFit: "cover" }} />
                  <span className="parcours-etiquette">Pour les pâtissiers</span>
                </div>
                <ol className="etapes-liste">
                  {ETAPES_PROS.map((e, i) => (
                    <li key={e.titre}>
                      <span className="etape-icone">{e.icone}<span className="etape-num">{i + 1}</span></span>
                      <span><strong>{e.titre}</strong><span className="doux petit">{e.texte}</span></span>
                    </li>
                  ))}
                </ol>
                <Link href="/inscription" className="btn btn-secondaire">Devenir pâtissier partenaire</Link>
              </article>
            </div>
          </div>
        </section>

        {/* ---------- Avantages ---------- */}
        <section className="conteneur section">
          <h2 className="centre titre-souligne">Pourquoi choisir Atelier Sucré ?</h2>
          <div className="avantages">
            {AVANTAGES.map((a) => (
              <div key={a.titre} className="avantage">
                <span className="rond-icone">{a.icone}</span>
                <h3>{a.titre}</h3>
                <p className="doux petit">{a.texte}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- Bandeau pâtissiers ---------- */}
        <section className="conteneur section">
          <div className="bandeau-pro">
            <div className="bandeau-pro-photo">
              <Image src="/images/photos/choux.webp" alt="Saint-Honoré au chocolat" fill sizes="(max-width: 900px) 100vw, 45vw" style={{ objectFit: "cover" }} />
            </div>
            <div className="bandeau-pro-texte">
              <p className="surtitre">Pâtissiers</p>
              <h2>Vos demandes de devis, sans vous perdre dans les messages</h2>
              <ul className="liste-check">
                {["Une vitrine à votre nom, prête pour votre bio Instagram", "Devis, acomptes et soldes suivis automatiquement", "Calendrier des retraits et dates bloquées", "Démarrage gratuit, sans engagement"].map((t) => (
                  <li key={t}><IcoCheck taille={18} /> {t}</li>
                ))}
              </ul>
              <div className="rangee">
                <Link href="/inscription" className="btn btn-primaire">Créer ma vitrine</Link>
                <Link href="/tarifs" className="btn btn-fantome">Voir les offres pros</Link>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section id="faq" className="conteneur section" style={{ maxWidth: 860 }}>
          <h2 className="centre titre-souligne">Questions fréquentes</h2>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<IcoChevronBas taille={18} /></summary>
                <p>{f.r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <PiedDePage />

      <script
        type="application/ld+json"
        // Données structurées : site et organisation (aucune note ni avis inventé).
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Atelier Sucré",
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
            potentialAction: {
              "@type": "SearchAction",
              target: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/patissiers?ville={ville}`,
              "query-input": "required name=ville",
            },
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
