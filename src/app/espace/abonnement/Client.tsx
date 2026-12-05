"use client";

import { useActionState, useState, useTransition } from "react";
import { activerCode, choisirOffre, gererAbonnement, type EtatAbo } from "./actions";
import { BoutonEnvoi, MessageEtat } from "@/components/ui";

export function BoutonOffre({ offre, libelle, retour, vedette, descente = false }: { offre: string; libelle: string; retour: string; vedette: boolean; descente?: boolean }) {
  const [etat, action] = useActionState(choisirOffre, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (offre === "essentiel" && descente && !window.confirm("Revenir à Essentiel ? Vos données sont conservées, mais vous ne pourrez plus publier de vente flash ni envoyer de devis.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="offre" value={offre} />
      <input type="hidden" name="retour" value={retour} />
      <MessageEtat etat={etat} />
      <BoutonEnvoi className={`btn btn-large ${vedette ? "btn-primaire" : "btn-secondaire"}`} enCours="Redirection…">{libelle}</BoutonEnvoi>
    </form>
  );
}

export function BoutonGerer() {
  const [etat, setEtat] = useState<EtatAbo>(null);
  const [enCours, demarrer] = useTransition();
  return (
    <>
      <MessageEtat etat={etat} />
      <button className="btn btn-primaire" style={{ marginTop: 12 }} disabled={enCours} onClick={() => demarrer(async () => setEtat(await gererAbonnement()))}>
        Gérer mon abonnement ›
      </button>
    </>
  );
}

export function FormulaireCode({ codeInitial = "" }: { codeInitial?: string }) {
  const [etat, action] = useActionState(activerCode, null);
  return (
    <form action={action} className="rangee" style={{ gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
      <label className="visuellement-cache" htmlFor="code-invitation">Code d&apos;invitation</label>
      <span className="saisie" style={{ flex: "1 1 180px" }}>
        <input
          id="code-invitation" name="code" required minLength={4} maxLength={40} placeholder="BETA-XXXXXXXX"
          autoCapitalize="characters" autoComplete="off" spellCheck={false} defaultValue={codeInitial} style={{ textTransform: "uppercase" }}
        />
      </span>
      <BoutonEnvoi className="btn btn-primaire" enCours="Vérification…">Activer</BoutonEnvoi>
      <div style={{ flexBasis: "100%" }}><MessageEtat etat={etat} /></div>
    </form>
  );
}
