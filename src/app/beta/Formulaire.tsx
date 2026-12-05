"use client";

import { useActionState } from "react";
import { candidater } from "./actions";
import { BoutonEnvoi, MessageEtat } from "@/components/ui";

export function FormulaireCandidature({ ouvert }: { ouvert: boolean }) {
  const [etat, action] = useActionState(candidater, null);
  if (etat?.succes) return <div className="alerte alerte-succes" role="status">{etat.succes}</div>;
  if (!ouvert) return <div className="alerte alerte-info">Les candidatures sont fermées pour le moment. Revenez bientôt !</div>;
  const v = etat?.valeurs ?? {};
  return (
    <form action={action} noValidate={false}>
      <div className="grille-2" style={{ gap: 0, columnGap: 14 }}>
        <label className="champ">
          <span className="etiquette">Prénom <span className="requis">*</span></span>
          <span className="saisie"><input name="prenom" required maxLength={60} autoComplete="given-name" defaultValue={v.prenom} /></span>
        </label>
        <label className="champ">
          <span className="etiquette">E-mail <span className="requis">*</span></span>
          <span className="saisie"><input name="email" type="email" inputMode="email" required maxLength={254} autoComplete="email" defaultValue={v.email} /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Ville</span>
          <span className="saisie"><input name="ville" maxLength={80} autoComplete="address-level2" defaultValue={v.ville} /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Instagram</span>
          <span className="saisie"><input name="instagram" maxLength={60} placeholder="@votre.compte" autoCapitalize="none" defaultValue={v.instagram} /></span>
        </label>
      </div>
      <label className="champ">
        <span className="etiquette">Votre activité</span>
        <span className="saisie"><input name="activite" maxLength={300} placeholder="Ex. : pâtissière à domicile, number cakes et wedding cakes" defaultValue={v.activite} /></span>
      </label>
      <label className="champ">
        <span className="etiquette">Ce que vous attendez d&apos;Atelier Sucré</span>
        <span className="saisie"><textarea name="message" maxLength={1500} defaultValue={v.message} /></span>
      </label>
      <label className="visuellement-cache" aria-hidden="true">
        Site web <input name="site_web" tabIndex={-1} autoComplete="off" />
      </label>
      <label className="rangee petit" style={{ alignItems: "flex-start", marginBottom: 16, flexWrap: "nowrap" }}>
        <input type="checkbox" name="accord" required style={{ marginTop: 4, width: 18, height: 18, accentColor: "var(--prune)" }} />
        <span className="doux">J&apos;accepte d&apos;être recontacté(e) par e-mail au sujet de la bêta. Mes informations ne servent qu&apos;à étudier ma candidature.</span>
      </label>
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Envoi…">Envoyer ma candidature</BoutonEnvoi>
    </form>
  );
}
