"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/admin", libelle: "Tableau de bord", exact: true },
  { href: "/admin/beta", libelle: "Bêta-testeurs", exact: true },
  { href: "/admin/beta/codes", libelle: "Codes d'invitation" },
  { href: "/admin/beta/candidatures", libelle: "Candidatures" },
  { href: "/admin/retours", libelle: "Retours et bugs" },
  { href: "/admin/journal", libelle: "Journal d'audit" },
];

export function NavAdmin({ mobile = false }: { mobile?: boolean }) {
  const chemin = usePathname();
  return (
    <nav className={mobile ? "onglets" : "pile"} style={mobile ? undefined : { gap: 4 }} aria-label={mobile ? "Sections" : undefined}>
      {LIENS.map((l) => {
        const actif = l.exact ? chemin === l.href : chemin.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={mobile ? "onglet" : "lien-nav"} aria-current={actif ? (mobile ? "true" : "page") : undefined}>
            {l.libelle}
          </Link>
        );
      })}
    </nav>
  );
}
