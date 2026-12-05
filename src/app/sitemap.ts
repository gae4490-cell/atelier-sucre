import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 3600;

/** Plan du site : pages publiques, vitrines publiées et publications en ligne (données réelles). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  const fixes: MetadataRoute.Sitemap = ["", "/patissiers", "/decouvrir", "/tarifs", "/beta", "/mentions-legales", "/cgu", "/cgv", "/confidentialite", "/annulation-remboursement"].map((p) => ({
    url: `${site}${p}`,
    changeFrequency: p === "" || p === "/decouvrir" ? "daily" : "monthly",
    priority: p === "" ? 1 : p === "/patissiers" || p === "/decouvrir" ? 0.8 : 0.3,
  }));
  try {
    const supabase = createPublicClient();
    const [{ data: ateliers }, { data: pubs }] = await Promise.all([
      supabase.from("ateliers").select("slug, updated_at").eq("publie", true).limit(5000),
      supabase.from("publications").select("code, updated_at, ateliers!inner(publie)").eq("statut", "publiee").eq("ateliers.publie", true).limit(5000),
    ]);
    return [
      ...fixes,
      ...(ateliers ?? []).map((a) => ({ url: `${site}/p/${a.slug}`, lastModified: a.updated_at, changeFrequency: "weekly" as const, priority: 0.7 })),
      ...(pubs ?? []).map((p) => ({ url: `${site}/g/${p.code}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.5 })),
    ];
  } catch {
    return fixes;
  }
}
