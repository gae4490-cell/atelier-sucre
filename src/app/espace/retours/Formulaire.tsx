"use client";

import { useActionState } from "react";
import { envoyerRetour } from "../abonnement/actions";
import { BoutonEnvoi, MessageEtat } from "@/components/ui";

export function FormulaireRetour({ page }: { page: string }) {
  const [etat, action] = useActionState(envoyerRetour, null);
  if (etat?.succes) {
    return (
      <div className="pile">
        <MessageEtat etat={etat} />
        <a href="/espace/retours" className="btn btn-secondaire">Envoyer un autre retour</a>
      </div>
    );
  }
  return (
    <form action={action}>
      <fieldset className="champ" style={{ border: 0, padding: 0 }}>
        <legend className="etiquette" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--texte-doux)", margin: "0 0 6px 4px" }}>Type de retour</legend>
        <div className="rangee" style={{ flexWrap: "wrap", gap: 8 }}>
          {[["bug", "Un bug"], ["suggestion", "Une idée"], ["question", "Une question"], ["autre", "Autre"]].map(([v, l], i) => (
            <label key={v} className="puce-choix">
              <input type="radio" name="type" value={v} defaultChecked={i === 0} /> {l}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="champ">
        <span className="etiquette">Page concernée (facultatif)</span>
        <span className="saisie"><input name="page" maxLength={300} defaultValue={page} placeholder="Ex. : Devis, Ma vitrine…" /></span>
      </label>
      <label className="champ">
        <span className="etiquette">Votre message <span className="requis">*</span></span>
        <span className="saisie"><textarea name="message" required minLength={5} maxLength={3000} placeholder="Décrivez ce qui s'est passé ou votre idée…" /></span>
      </label>
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Envoi…">Envoyer</BoutonEnvoi>
    </form>
  );
}
