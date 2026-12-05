// Crée (ou met à jour) un compte administrateur Atelier Sucré.
//
// Usage (projet Supabase de TEST, migration 6 appliquée) :
//   CONFIRMER_PROJET=<ref-du-projet> npm run admin:creer -- --email vous@exemple.fr
//   CONFIRMER_PROJET=<ref-du-projet> npm run admin:creer -- --email vous@exemple.fr --mot-de-passe "VotreMotDePasse"
//
// <ref-du-projet> est le début de l'URL Supabase : https://<ref>.supabase.co
// Cette confirmation évite de viser par erreur le projet de production.
// Sans --mot-de-passe, un mot de passe fort est généré et affiché UNE seule fois.
// Aucun identifiant n'est écrit dans le code ni dans un fichier.

import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

function argument(nom) {
  const i = process.argv.indexOf(`--${nom}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !cle) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être définis dans .env.local.");
  process.exit(1);
}

const ref = new URL(url).hostname.split(".")[0];
if (process.env.CONFIRMER_PROJET !== ref) {
  console.error(`Projet visé : ${new URL(url).hostname}`);
  console.error(`Par sécurité, relancez avec CONFIRMER_PROJET=${ref} si c'est bien votre projet de TEST.`);
  process.exit(1);
}

const email = String(argument("email") ?? "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Indiquez une adresse valide : --email vous@exemple.fr");
  process.exit(1);
}
const fourni = argument("mot-de-passe");
if (fourni !== undefined && fourni.length < 12) {
  console.error("Le mot de passe administrateur doit contenir au moins 12 caractères.");
  process.exit(1);
}
const motDePasse = fourni ?? `${randomBytes(15).toString("base64url")}!9a`;

const admin = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false } });

async function trouverUtilisateur() {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

// La table doit exister (migration 6) avant de créer quoi que ce soit.
const { error: errTable } = await admin.from("plateforme_admins").select("user_id", { head: true, count: "exact" });
if (errTable) {
  console.error("Table plateforme_admins introuvable : appliquez d'abord supabase/migrations/20261204000006_beta.sql.");
  process.exit(1);
}

let utilisateur = await trouverUtilisateur();
if (utilisateur) {
  const { error } = await admin.auth.admin.updateUserById(utilisateur.id, { password: motDePasse, email_confirm: true });
  if (error) throw error;
  console.log(`Compte existant : mot de passe remplacé pour ${email}.`);
} else {
  const { data, error } = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
  if (error) throw error;
  utilisateur = data.user;
  console.log(`Compte créé : ${email}.`);
}

const { error: errAdmin } = await admin
  .from("plateforme_admins")
  .upsert({ user_id: utilisateur.id, role: "proprietaire" }, { onConflict: "user_id" });
if (errAdmin) throw errAdmin;

console.log("\nCompte administrateur prêt.");
console.log(`  Identifiant  : ${email}`);
console.log(`  Mot de passe : ${motDePasse}`);
console.log(`  Connexion    : ${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/connexion?suivant=/admin`);
console.log("\nNotez ce mot de passe dans un gestionnaire de mots de passe : il n'est enregistré nulle part ailleurs.");
