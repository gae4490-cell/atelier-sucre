import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/beta";
import { createAdminClient } from "@/lib/supabase/admin";
import { basculerCode } from "../../actions";
import { BoutonCopier } from "@/components/ui";
import { FormCreerCode } from "../Formulaires";

export const metadata: Metadata = { title: "Codes d'invitation" };

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

export default async function PageCodes() {
  await exigerAdmin();
  const { data: codes } = await createAdminClient()
    .from("beta_codes")
    .select("id, code, offre, duree_jours, max_utilisations, utilisations, email, valide_jusqua, actif, note, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const maintenant = Date.now();

  return (
    <>
      <h1 className="titre-page">Codes d&apos;invitation</h1>
      <section className="carte" style={{ marginBottom: 22 }}>
        <h2 style={{ marginTop: 0, fontSize: "1.3rem" }}>Nouveau code</h2>
        <FormCreerCode />
      </section>

      {(codes ?? []).length === 0 ? (
        <p className="etat-vide">Aucun code pour le moment.</p>
      ) : (
        <div className="liste-admin">
          {(codes ?? []).map((c) => {
            const perime = c.valide_jusqua && new Date(c.valide_jusqua).getTime() < maintenant;
            const epuise = c.utilisations >= c.max_utilisations;
            const etat = !c.actif ? ["Désactivé", "badge-gris"] : perime ? ["Périmé", "badge-gris"] : epuise ? ["Épuisé", "badge-ambre"] : ["Actif", "badge-vert"];
            return (
              <article key={c.id} className="ligne-admin">
                <div>
                  <div className="titre"><span className="code-beta">{c.code}</span> <span className={`badge ${etat[1]}`}>{etat[0]}</span></div>
                  <div className="meta">
                    {c.offre} · {c.duree_jours} jours · {c.utilisations}/{c.max_utilisations} utilisation{c.max_utilisations > 1 ? "s" : ""}
                    {c.email && ` · réservé à ${c.email}`}
                    {c.valide_jusqua && ` · jusqu'au ${date(c.valide_jusqua)}`}
                  </div>
                  {c.note && <div className="meta">{c.note}</div>}
                </div>
                <div className="meta">Créé le {date(c.created_at)}</div>
                <div className="actions">
                  <BoutonCopier texte={c.code} libelle="Copier" className="btn btn-fantome btn-petit" />
                  <form action={basculerCode}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="actif" value={c.actif ? "0" : "1"} />
                    <button className={`btn btn-petit ${c.actif ? "btn-secondaire" : "btn-primaire"}`}>{c.actif ? "Désactiver" : "Réactiver"}</button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
