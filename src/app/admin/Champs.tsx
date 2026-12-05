"use client";

import { useState } from "react";
import { DUREES_BETA } from "@/lib/beta-calcul";

/** Durée : 7, 15, 30, 60, 90 jours ou personnalisée (1 à 365). */
export function ChampDuree({ defaut = 30 }: { defaut?: number }) {
  const [perso, setPerso] = useState(false);
  return (
    <div className="champ">
      <span className="etiquette">Durée offerte</span>
      <div className="rangee" style={{ gap: 8, flexWrap: "nowrap" }}>
        <span className="saisie" style={{ flex: 1 }}>
          <select name="duree" defaultValue={String(defaut)} onChange={(e) => setPerso(e.target.value === "perso")}>
            {DUREES_BETA.map((d) => <option key={d} value={d}>{d} jours</option>)}
            <option value="perso">Personnalisée…</option>
          </select>
        </span>
        {perso && (
          <span className="saisie" style={{ width: 120 }}>
            <input name="duree_perso" type="number" min={1} max={365} required inputMode="numeric" aria-label="Nombre de jours" />
          </span>
        )}
      </div>
    </div>
  );
}

export function ChampOffre({ defaut = "pro" }: { defaut?: string }) {
  return (
    <label className="champ">
      <span className="etiquette">Abonnement offert</span>
      <span className="saisie">
        <select name="offre" defaultValue={defaut}>
          <option value="essentiel">Essentiel</option>
          <option value="pro">Pro</option>
          <option value="atelier">Atelier</option>
        </select>
      </span>
    </label>
  );
}
