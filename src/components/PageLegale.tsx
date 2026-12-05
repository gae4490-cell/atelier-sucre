import { EntetePublique } from "./EntetePublique";
import { PiedDePage } from "./PiedDePage";

export type SectionLegale = { titre: string; paragraphes: (string | string[])[] };

/** Gabarit des pages légales. Les mentions [À COMPLÉTER] sont mises en évidence. */
export function PageLegale({ titre, intro, sections, maj }: { titre: string; intro?: string; sections: SectionLegale[]; maj: string }) {
  const rendu = (t: string) =>
    t.split(/(\[À COMPLÉTER[^\]]*\])/g).map((m, i) => (m.startsWith("[À COMPLÉTER") ? <mark key={i} className="a-completer">{m}</mark> : m));
  return (
    <>
      <EntetePublique />
      <main className="conteneur page-legale">
        <h1>{titre}</h1>
        <p className="petit doux">Dernière mise à jour : {maj}</p>
        <div className="alerte alerte-ambre" role="note">
          Document préparé pour la version pilote. Il doit être complété et relu par un professionnel du droit avant l&apos;ouverture au public.
        </div>
        {intro && <p>{rendu(intro)}</p>}
        {sections.map((s) => (
          <section key={s.titre}>
            <h2>{s.titre}</h2>
            {s.paragraphes.map((p, i) =>
              Array.isArray(p) ? (
                <ul key={i}>{p.map((x) => <li key={x}>{rendu(x)}</li>)}</ul>
              ) : (
                <p key={i}>{rendu(p)}</p>
              ),
            )}
          </section>
        ))}
      </main>
      <PiedDePage />
    </>
  );
}
