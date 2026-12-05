import type { Metadata } from "next";
import Link from "next/link";
import { exigerAdmin } from "@/lib/beta";
import { IcoBouclierAdmin, IcoSortie } from "@/components/icones";
import { NavAdmin } from "./Navigation";

export const metadata: Metadata = { title: { template: "%s · Administration", default: "Administration" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  // Vérifié côté serveur à chaque requête ; 404 pour un compte non administrateur.
  const { user } = await exigerAdmin();
  return (
    <div className="espace">
      <aside className="barre-laterale" aria-label="Navigation administration">
        <Link href="/admin" className="logo-marque"><IcoBouclierAdmin taille={28} /> Administration</Link>
        <NavAdmin />
        <div className="bas">
          <p className="petit" style={{ margin: "0 8px 10px", opacity: 0.8, overflowWrap: "anywhere" }}>{user.email}</p>
          <form action="/auth/deconnexion" method="post">
            <button className="lien-nav" style={{ background: "none", border: 0, width: "100%", cursor: "pointer" }}><IcoSortie /> Se déconnecter</button>
          </form>
        </div>
      </aside>
      <div className="contenu-espace contenu-admin">
        <div className="entete-mobile">
          <Link href="/admin" className="logo-marque"><IcoBouclierAdmin taille={26} /> Administration</Link>
        </div>
        <div className="admin-onglets-mobile"><NavAdmin mobile /></div>
        {children}
      </div>
    </div>
  );
}
