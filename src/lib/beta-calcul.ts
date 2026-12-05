// Règles du programme bêta indépendantes de la base (testées dans tests/beta.test.ts).
// Les contrôles qui comptent (codes, cumul, droits) sont faits en base : ceci ne sert qu'à l'affichage.

export const DUREES_BETA = [7, 15, 30, 60, 90] as const;
export const OFFRES_BETA = ["essentiel", "pro", "atelier"] as const;
export type OffreBeta = (typeof OFFRES_BETA)[number];

const JOUR = 86_400_000;

/** Jours restants arrondis au jour supérieur (0 si terminé). */
export function joursRestants(fin: string | Date, maintenant: Date = new Date()): number {
  const ms = new Date(fin).getTime() - maintenant.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / JOUR);
}

/** Palier de rappel : 7, 3 ou 1 jour avant la fin ; 0 = terminé depuis moins de 3 jours ; null = rien à envoyer. */
export function palierRappel(fin: string | Date, maintenant: Date = new Date()): 7 | 3 | 1 | 0 | null {
  const ms = new Date(fin).getTime() - maintenant.getTime();
  if (ms <= 0) return ms > -3 * JOUR ? 0 : null;
  const j = Math.ceil(ms / JOUR);
  if (j <= 1) return 1;
  if (j <= 3) return 3;
  if (j <= 7) return 7;
  return null;
}

/** Normalise un code saisi (espaces, minuscules). null s'il est manifestement invalide. */
export function normaliserCode(saisie: unknown): string | null {
  const c = String(saisie ?? "").trim().toUpperCase().replace(/\s+/g, "");
  return /^[A-Z0-9-]{4,40}$/.test(c) ? c : null;
}

export function offreBetaValide(v: unknown): OffreBeta | null {
  return OFFRES_BETA.includes(v as OffreBeta) ? (v as OffreBeta) : null;
}

/** Durée en jours : une des durées proposées ou une durée personnalisée de 1 à 365 jours. */
export function dureeValide(v: unknown): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 365 ? n : null;
}

const MESSAGES: Record<string, string> = {
  code_invalide: "Ce code n'existe pas, a été désactivé ou n'est plus valable.",
  code_epuise: "Ce code a déjà été utilisé le nombre de fois prévu.",
  code_reserve: "Ce code est réservé à une autre adresse e-mail.",
  deja_beneficiaire: "Votre atelier a déjà bénéficié d'une période offerte : elle ne peut pas être cumulée.",
  abonnement_payant_actif: "Vous avez déjà un abonnement payant en cours : le code n'est pas nécessaire.",
  atelier_requis: "Créez d'abord votre atelier, puis activez votre code.",
  admin_requis: "Action réservée aux administrateurs.",
  code_existant: "Ce code existe déjà. Choisissez-en un autre.",
  deja_acceptee: "Cette candidature a déjà été acceptée.",
  introuvable: "Élément introuvable.",
  duree_invalide: "La durée doit être comprise entre 1 et 365 jours.",
};

/** Message lisible pour une erreur levée par les fonctions SQL du programme bêta. */
export function messageErreurBeta(brut: string | undefined | null): string {
  const cle = Object.keys(MESSAGES).find((k) => brut?.includes(k));
  return cle ? MESSAGES[cle]! : "L'opération n'a pas abouti. Réessayez.";
}

/** Taux de conversion en % (une décimale), 0 si aucun bêta-testeur. */
export function tauxConversion(convertis: number, total: number): number {
  return total > 0 ? Math.round((convertis / total) * 1000) / 10 : 0;
}
