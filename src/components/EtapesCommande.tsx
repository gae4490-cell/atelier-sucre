import { IcoCarte, IcoCheck, IcoDocument, IcoGateau, IcoBulle } from "./icones";

const ETAPES = [
  { libelle: "Demande", icone: <IcoBulle taille={18} /> },
  { libelle: "Devis", icone: <IcoDocument taille={18} /> },
  { libelle: "Paiement", icone: <IcoCarte taille={18} /> },
  { libelle: "Confirmation", icone: <IcoGateau taille={18} /> },
];

/** Frise du parcours client : étapes passées cochées, étape en cours mise en avant. */
export function EtapesCommande({ courante }: { courante: 0 | 1 | 2 | 3 | 4 }) {
  return (
    <ol className="frise" aria-label="Avancement de votre commande">
      {ETAPES.map((e, i) => {
        const etat = i < courante ? "faite" : i === courante ? "active" : "";
        return (
          <li key={e.libelle} className={etat} aria-current={i === courante ? "step" : undefined}>
            <span className="frise-pastille">{i < courante ? <IcoCheck taille={18} /> : e.icone}</span>
            <span className="frise-libelle">{e.libelle}</span>
          </li>
        );
      })}
    </ol>
  );
}
