import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { CATEGORIES } from "@/lib/publications";

export type FichePatissier = {
  id: string;
  slug: string;
  nom: string;
  ville: string | null;
  accroche: string | null;
  logo_path: string | null;
  couverture_path: string | null;
  livraison_active: boolean;
  specialites: string[];
  prixMinCents: number | null;
  photo: string | null; // chemin dans le bucket « vitrines »
};

/** Nettoie une saisie de ville pour un filtre ilike (pas de jokers ni de syntaxe PostgREST). */
export function nettoyerVille(v: unknown): string {
  return String(v ?? "").slice(0, 80).replace(/[%_,()*\\]/g, " ").replace(/\s+/g, " ").trim();
}

export function categorieValide(c: unknown): (typeof CATEGORIES)[number] | "" {
  return CATEGORIES.includes(c as (typeof CATEGORIES)[number]) ? (c as (typeof CATEGORIES)[number]) : "";
}

/**
 * Ateliers publiés, avec spécialités et prix « à partir de » calculés à partir de
 * leurs publications réelles (rien d'inventé). Deux requêtes, quel que soit le nombre d'ateliers.
 */
export async function chercherPatissiers(o: { ville?: string; categorie?: string; limite?: number }): Promise<FichePatissier[]> {
  const supabase = createPublicClient();
  let req = supabase
    .from("ateliers")
    .select("id, slug, nom, ville, accroche, logo_path, couverture_path, livraison_active, publie_le")
    .eq("publie", true)
    .order("publie_le", { ascending: false, nullsFirst: false })
    .limit(Math.min(o.limite ?? 24, 60));
  if (o.ville) req = req.ilike("ville", `%${o.ville}%`);
  const { data: ateliers, error } = await req;
  if (error || !ateliers?.length) return [];

  const { data: pubs } = await supabase
    .from("publications")
    .select("atelier_id, categorie, prix_cents, type, publiee_le, publication_photos(path, path_vignette, position)")
    .eq("statut", "publiee")
    .in("atelier_id", ateliers.map((a) => a.id))
    .order("publiee_le", { ascending: false })
    .limit(400);

  const fiches = ateliers.map((a) => {
    const siennes = (pubs ?? []).filter((p) => p.atelier_id === a.id);
    const specialites = [...new Set(siennes.map((p) => p.categorie).filter((c): c is string => !!c && c !== "Autre"))].slice(0, 3);
    const prix = siennes.map((p) => p.prix_cents).filter((x): x is number => typeof x === "number" && x > 0);
    const premiere = siennes
      .flatMap((p) => (p.publication_photos as { path: string; path_vignette: string | null; position: number }[]) ?? [])
      .sort((x, y) => x.position - y.position)[0];
    return {
      id: a.id, slug: a.slug, nom: a.nom, ville: a.ville, accroche: a.accroche, logo_path: a.logo_path,
      couverture_path: a.couverture_path, livraison_active: a.livraison_active,
      specialites, prixMinCents: prix.length ? Math.min(...prix) : null,
      photo: a.couverture_path ?? premiere?.path_vignette ?? premiere?.path ?? null,
      _categories: new Set(siennes.map((p) => p.categorie)),
    };
  });
  return fiches
    .filter((f) => !o.categorie || f._categories.has(o.categorie))
    .map(({ _categories, ...f }) => f);
}
