"use client";

import { useActionState } from "react";
import { accepterCandidature, creerCode, offrirAcces, prolongerAcces, reglerBeta, type EtatAdmin } from "../actions";
import { BoutonCopier, BoutonEnvoi, MessageEtat } from "@/components/ui";
import { ChampDuree, ChampOffre } from "../Champs";

function CodeCree({ etat }: { etat: EtatAdmin }) {
  if (!etat?.code) return null;
  return (
    <div className="carte-rose rangee espace-entre" style={{ padding: "10px 14px", marginBottom: 12 }}>
      <span>Code : <span className="code-beta">{etat.code}</span></span>
      <BoutonCopier texte={etat.code} libelle="Copier" className="btn btn-secondaire btn-petit" />
    </div>
  );
}

export function FormCreerCode() {
  const [etat, action] = useActionState(creerCode, null);
  return (
    <form action={action}>
      <div className="grille-2" style={{ gap: 0, columnGap: 14 }}>
        <ChampOffre />
        <ChampDuree />
        <label className="champ">
          <span className="etiquette">Nombre d&apos;utilisations</span>
          <span className="saisie"><input name="max_utilisations" type="number" min={1} max={10000} defaultValue={1} required inputMode="numeric" /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Réservé à l&apos;e-mail (facultatif)</span>
          <span className="saisie"><input name="email" type="email" maxLength={254} placeholder="patissiere@exemple.fr" /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Code personnalisé (facultatif)</span>
          <span className="saisie"><input name="code" maxLength={40} placeholder="Généré automatiquement" style={{ textTransform: "uppercase" }} /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Utilisable jusqu&apos;au (facultatif)</span>
          <span className="saisie"><input name="valide_jusqua" type="date" /></span>
        </label>
      </div>
      <label className="champ">
        <span className="etiquette">Note interne</span>
        <span className="saisie"><input name="note" maxLength={200} placeholder="Ex. : salon de Melun" /></span>
      </label>
      <MessageEtat etat={etat} />
      <CodeCree etat={etat} />
      <BoutonEnvoi enCours="Création…">Générer le code</BoutonEnvoi>
    </form>
  );
}

export function FormOffrir() {
  const [etat, action] = useActionState(offrirAcces, null);
  return (
    <form action={action}>
      <label className="champ">
        <span className="etiquette">Pâtissier (lien de vitrine ou e-mail)</span>
        <span className="saisie"><input name="cible" required maxLength={254} placeholder="les-gateaux-de-lina ou lina@exemple.fr" autoCapitalize="none" /></span>
      </label>
      <div className="grille-2" style={{ gap: 0, columnGap: 14 }}>
        <ChampOffre />
        <ChampDuree />
      </div>
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="…">Offrir l&apos;abonnement</BoutonEnvoi>
    </form>
  );
}

export function FormProlonger({ atelierId }: { atelierId: string }) {
  const [etat, action] = useActionState(prolongerAcces, null);
  return (
    <form action={action} className="rangee" style={{ gap: 6, flexWrap: "nowrap" }}>
      <input type="hidden" name="atelier_id" value={atelierId} />
      <span className="saisie" style={{ width: 88, minHeight: 40 }}>
        <input name="jours" type="number" min={1} max={365} defaultValue={15} required inputMode="numeric" aria-label="Jours à ajouter" />
      </span>
      <BoutonEnvoi className="btn btn-secondaire btn-petit" enCours="…">Prolonger</BoutonEnvoi>
      {etat && <span className={`petit ${etat.erreur ? "texte-erreur" : "doux"}`} role="status">{etat.erreur ?? etat.succes}</span>}
    </form>
  );
}

export function FormReglages({ valeurs }: { valeurs: { places: number; ouvertes: boolean; pct: number; mois: number } }) {
  const [etat, action] = useActionState(reglerBeta, null);
  return (
    <form action={action}>
      <div className="grille-3" style={{ gap: 0, columnGap: 14 }}>
        <label className="champ">
          <span className="etiquette">Places bêta</span>
          <span className="saisie"><input name="places" type="number" min={0} max={100000} defaultValue={valeurs.places} required /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Remise fondateur (%)</span>
          <span className="saisie"><input name="remise_pct" type="number" min={0} max={100} defaultValue={valeurs.pct} required /></span>
        </label>
        <label className="champ">
          <span className="etiquette">Durée de la remise (mois)</span>
          <span className="saisie"><input name="remise_mois" type="number" min={0} max={120} defaultValue={valeurs.mois} required /></span>
        </label>
      </div>
      <label className="interrupteur"><span>Candidatures ouvertes sur /beta</span><input type="checkbox" name="ouvertes" defaultChecked={valeurs.ouvertes} /></label>
      <p className="aide">La remise affichée doit correspondre au coupon Stripe défini dans STRIPE_COUPON_FONDATEUR (c&apos;est lui qui s&apos;applique réellement).</p>
      <MessageEtat etat={etat} />
      <BoutonEnvoi className="btn btn-secondaire" enCours="…">Enregistrer</BoutonEnvoi>
    </form>
  );
}

export function FormAccepter({ id }: { id: string }) {
  const [etat, action] = useActionState(accepterCandidature, null);
  if (etat?.succes) {
    return (
      <div className="pile" style={{ gap: 6 }}>
        <span className="petit doux">{etat.succes}</span>
        <CodeCree etat={etat} />
      </div>
    );
  }
  return (
    <form action={action} className="rangee" style={{ gap: 6 }}>
      <input type="hidden" name="id" value={id} />
      <span className="saisie" style={{ minHeight: 40 }}>
        <select name="offre" defaultValue="pro" aria-label="Offre"><option value="essentiel">Essentiel</option><option value="pro">Pro</option><option value="atelier">Atelier</option></select>
      </span>
      <span className="saisie" style={{ minHeight: 40 }}>
        <select name="jours" defaultValue="30" aria-label="Durée">{[7, 15, 30, 60, 90].map((d) => <option key={d} value={d}>{d} j</option>)}</select>
      </span>
      <BoutonEnvoi className="btn btn-primaire btn-petit" enCours="…">Accepter</BoutonEnvoi>
      {etat?.erreur && <span className="petit texte-erreur">{etat.erreur}</span>}
    </form>
  );
}
