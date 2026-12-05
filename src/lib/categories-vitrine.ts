import type { CATEGORIES } from "@/lib/publications";

/**
 * Catégories mises en avant sur l'accueil. Chaque entrée renvoie vers le fil
 * « Découvrir » filtré sur une vraie valeur de catégorie des publications.
 * Photos : voir src/lib/credits-photos.ts (licences et auteurs).
 */
export const CATEGORIES_ACCUEIL: { libelle: string; categorie: (typeof CATEGORIES)[number]; image: string }[] = [
  { libelle: "Gâteaux d'anniversaire", categorie: "Gâteau d'anniversaire", image: "/images/photos/anniversaire.webp" },
  { libelle: "Wedding cakes", categorie: "Wedding cake", image: "/images/photos/wedding.webp" },
  { libelle: "Layer cakes", categorie: "Layer cake", image: "/images/photos/layer.webp" },
  { libelle: "Cupcakes", categorie: "Cupcakes", image: "/images/photos/cupcakes.webp" },
  { libelle: "Number cakes", categorie: "Number cake", image: "/images/photos/number.webp" },
  { libelle: "Entremets", categorie: "Entremets", image: "/images/photos/entremets.webp" },
  { libelle: "Pâtisseries orientales", categorie: "Pâtisseries orientales", image: "/images/photos/orientales.webp" },
  { libelle: "Macarons", categorie: "Macarons", image: "/images/photos/macarons.webp" },
  { libelle: "Cookies", categorie: "Cookies", image: "/images/photos/cookies.webp" },
  { libelle: "Créations personnalisées", categorie: "Création personnalisée", image: "/images/photos/personnalisees.webp" },
];
