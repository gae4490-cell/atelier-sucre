import type { Metadata } from "next";
import { exigerAdmin } from "@/lib/beta";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Journal d'audit" };

const quand = (iso: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "medium", timeZone: "Europe/Paris" }).format(new Date(iso));

/** Journal en lecture seule : aucune fonction ne permet de le modifier ou de l'effacer. */
export default async function PageJournal() {
  await exigerAdmin();
  const admin = createAdminClient();
  const { data } = await admin.from("admin_journal").select("id, admin_id, action, cible, details, created_at").order("created_at", { ascending: false }).limit(300);
  const ids = [...new Set((data ?? []).map((j) => j.admin_id).filter(Boolean))] as string[];
  const emails = new Map<string, string>();
  await Promise.all(ids.map(async (id) => {
    const { data: u } = await admin.auth.admin.getUserById(id);
    if (u?.user?.email) emails.set(id, u.user.email);
  }));

  return (
    <>
      <h1 className="titre-page">Journal d&apos;audit</h1>
      <p className="doux" style={{ marginTop: -8 }}>Les 300 dernières actions administratives.</p>
      {(data ?? []).length === 0 ? (
        <p className="etat-vide">Aucune action enregistrée.</p>
      ) : (
        <div className="liste-admin">
          {(data ?? []).map((j) => (
            <article key={j.id} className="ligne-admin">
              <div>
                <div className="titre">{j.action.replaceAll("_", " ")}</div>
                <div className="meta">{j.cible ?? ""} {Object.keys(j.details ?? {}).length > 0 && <code>{JSON.stringify(j.details)}</code>}</div>
              </div>
              <div className="meta">{j.admin_id ? emails.get(j.admin_id) ?? j.admin_id.slice(0, 8) : "—"}</div>
              <div className="meta">{quand(j.created_at)}</div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
