import type { Metadata } from "next";
import Link from "next/link";
import { exigerAdmin } from "@/lib/beta";
import { createAdminClient } from "@/lib/supabase/admin";
import { refuserCandidature } from "../../actions";
import { FormAccepter } from "../Formulaires";

export const metadata: Metadata = { title: "Candidatures" };

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });

export default async function PageCandidatures({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await exigerAdmin();
  const sp = await searchParams;
  const statut = ["nouvelle", "acceptee", "refusee"].includes(sp.statut ?? "") ? sp.statut! : "nouvelle";
  const { data } = await createAdminClient()
    .from("beta_candidatures")
    .select("id, prenom, email, ville, instagram, activite, message, statut, created_at, beta_codes(code)")
    .eq("statut", statut)
    .order("created_at", { ascending: false })
    .limit(300);

  return (
    <>
      <h1 className="titre-page">Candidatures bêta</h1>
      <nav className="onglets" aria-label="Statut">
        {[["nouvelle", "À traiter"], ["acceptee", "Acceptées"], ["refusee", "Refusées"]].map(([s, l]) => (
          <Link key={s} href={`/admin/beta/candidatures?statut=${s}`} className="onglet" aria-current={statut === s ? "true" : undefined}>{l}</Link>
        ))}
      </nav>
      {(data ?? []).length === 0 ? (
        <p className="etat-vide">Aucune candidature.</p>
      ) : (
        <div className="liste-admin">
          {(data ?? []).map((c) => {
            const code = (Array.isArray(c.beta_codes) ? c.beta_codes[0] : c.beta_codes) as { code: string } | null;
            return (
              <article key={c.id} className="ligne-admin">
                <div>
                  <div className="titre">{c.prenom} · <a href={`mailto:${c.email}`}>{c.email}</a></div>
                  <div className="meta">
                    {[c.ville, c.instagram && `@${c.instagram}`, c.activite].filter(Boolean).join(" · ") || "—"}
                  </div>
                  {c.message && <p className="meta" style={{ margin: "6px 0 0", whiteSpace: "pre-line" }}>{c.message}</p>}
                </div>
                <div className="meta">
                  Reçue le {date(c.created_at)}
                  {code && <> · code <span className="code-beta">{code.code}</span></>}
                </div>
                <div className="actions">
                  {c.statut === "nouvelle" && (
                    <>
                      <FormAccepter id={c.id} />
                      <form action={refuserCandidature}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="btn btn-fantome btn-petit">Refuser</button>
                      </form>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
