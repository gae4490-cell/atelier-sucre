import Link from "next/link";
import type { FichePatissier } from "@/lib/annuaire";
import { urlPublique } from "@/lib/navigation";
import { formaterEuros } from "@/lib/argent";
import { IcoBulle, IcoEpingle, IcoGateau } from "./icones";

export function CartePatissier({ p }: { p: FichePatissier }) {
  const photo = urlPublique(p.photo);
  const logo = urlPublique(p.logo_path);
  return (
    <article className="carte-patissier">
      <Link href={`/p/${p.slug}?src=decouvrir`} className="carte-patissier-photo" tabIndex={-1} aria-hidden="true">
        {photo ? <img src={photo} alt="" loading="lazy" decoding="async" /> : <IcoGateau taille={44} />}
      </Link>
      <div className="carte-patissier-corps">
        <div className="rangee" style={{ gap: 10, flexWrap: "nowrap", alignItems: "flex-start" }}>
          <span className="avatar" style={{ background: "var(--rose)", color: "var(--prune)", flex: "none" }}>
            {logo ? <img src={logo} alt="" /> : <IcoGateau taille={20} />}
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3><Link href={`/p/${p.slug}?src=decouvrir`}>{p.nom}</Link></h3>
            {p.ville && <span className="petit doux rangee" style={{ gap: 4 }}><IcoEpingle taille={14} /> {p.ville}</span>}
          </div>
          {p.prixMinCents != null && (
            <span className="prix-depuis"><small>À partir de</small>{formaterEuros(p.prixMinCents)}</span>
          )}
        </div>
        {p.accroche && <p className="petit doux carte-patissier-accroche">{p.accroche}</p>}
        {p.specialites.length > 0 && (
          <div className="rangee" style={{ gap: 6 }}>
            {p.specialites.map((s) => <span key={s} className="puce">{s}</span>)}
          </div>
        )}
        <div className="carte-patissier-actions">
          <Link href={`/p/${p.slug}?src=decouvrir`} className="btn btn-fantome btn-petit">Voir le profil</Link>
          <Link href={`/p/${p.slug}/demande?src=decouvrir`} className="btn btn-primaire btn-petit"><IcoBulle taille={18} /> Demander un devis</Link>
        </div>
      </div>
    </article>
  );
}
