import type { Metadata } from "next";
import Link from "next/link";
import { exigerAdmin } from "@/lib/beta";
import { createAdminClient } from "@/lib/supabase/admin";
import { changerStatutRetour } from "../actions";

export const metadata: Metadata = { title: "Retours et bugs" };

const TYPES: Record<string, string> = { bug: "Bug", suggestion: "Idée", question: "Question", autre: "Autre" };
const quand = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(iso));

export default async function PageRetoursAdmin({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await exigerAdmin();
  const sp = await searchParams;
  const statut = ["nouveau", "en_cours", "traite"].includes(sp.statut ?? "") ? sp.statut! : "nouveau";
  const { data } = await createAdminClient()
    .from("retours")
    .select("id, type, message, page, statut, created_at, ateliers(nom, slug)")
    .eq("statut", statut)
    .order("created_at", { ascending: false })
    .limit(300);

  return (
    <>
      <h1 className="titre-page">Retours et bugs</h1>
      <nav className="onglets" aria-label="Statut">
        {[["nouveau", "Nouveaux"], ["en_cours", "En cours"], ["traite", "Traités"]].map(([s, l]) => (
          <Link key={s} href={`/admin/retours?statut=${s}`} className="onglet" aria-current={statut === s ? "true" : undefined}>{l}</Link>
        ))}
      </nav>
      {(data ?? []).length === 0 ? (
        <p className="etat-vide">Aucun retour.</p>
      ) : (
        <div className="liste-admin">
          {(data ?? []).map((r) => {
            const a = (Array.isArray(r.ateliers) ? r.ateliers[0] : r.ateliers) as { nom: string; slug: string } | null;
            return (
              <article key={r.id} className="ligne-admin">
                <div>
                  <div className="titre"><span className={`badge ${r.type === "bug" ? "badge-ambre" : "badge-prune"}`}>{TYPES[r.type]}</span> {a?.nom ?? "—"}</div>
                  <p style={{ margin: "6px 0 0", whiteSpace: "pre-line" }}>{r.message}</p>
                  {r.page && <div className="meta">Page : {r.page}</div>}
                </div>
                <div className="meta">{quand(r.created_at)}</div>
                <div className="actions">
                  {(["nouveau", "en_cours", "traite"] as const).filter((s) => s !== r.statut).map((s) => (
                    <form key={s} action={changerStatutRetour}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="statut" value={s} />
                      <button className="btn btn-fantome btn-petit">{s === "traite" ? "Marquer traité" : s === "en_cours" ? "En cours" : "Rouvrir"}</button>
                    </form>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
