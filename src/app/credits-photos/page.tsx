import type { Metadata } from "next";
import Image from "next/image";
import { EntetePublique } from "@/components/EntetePublique";
import { PiedDePage } from "@/components/PiedDePage";
import { CREDITS_PHOTOS } from "@/lib/credits-photos";

export const metadata: Metadata = { title: "Crédits photos" };

export default function CreditsPhotos() {
  return (
    <>
      <EntetePublique />
      <main className="conteneur page-legale">
        <h1>Crédits photos</h1>
        <p className="doux">Photos d&apos;illustration issues de Wikimedia Commons, utilisées selon leur licence. Les photos des vitrines appartiennent à leurs pâtissiers.</p>
        <ul className="credits">
          {CREDITS_PHOTOS.map((c) => (
            <li key={c.fichier}>
              <span className="credits-vignette"><Image src={c.fichier} alt="" fill sizes="72px" style={{ objectFit: "cover" }} /></span>
              <span>
                <a href={c.source} rel="noopener noreferrer" target="_blank">{c.titre}</a>
                <span className="petit doux"> · {c.auteur} · {c.licence}{c.licence.startsWith("CC BY") ? " (redimensionnée, convertie en WebP)" : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      </main>
      <PiedDePage />
    </>
  );
}
