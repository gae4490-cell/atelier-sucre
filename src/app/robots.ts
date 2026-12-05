import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return {
    rules: [{
      userAgent: "*",
      allow: "/",
      // Espaces privés, liens de paiement et pages techniques : jamais indexés.
      disallow: ["/espace", "/admin", "/api/", "/devis/", "/paiement/", "/paiement-simule/", "/reservation/", "/auth/", "/bienvenue"],
    }],
    sitemap: `${site}/sitemap.xml`,
  };
}
