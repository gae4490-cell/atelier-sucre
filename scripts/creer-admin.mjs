// Donne le rôle administrateur Atelier Sucré à un compte (existant ou nouveau).
//
// Usage, dans un terminal interactif :
//   CONFIRMER_PROJET=<ref-du-projet> npm run admin:creer -- --email vous@exemple.fr
//   (PowerShell : $env:CONFIRMER_PROJET="<ref>"; npm run admin:creer -- --email vous@exemple.fr)
//
// <ref-du-projet> est le début de l'URL Supabase : https://<ref>.supabase.co
//
// - Compte existant (par exemple votre compte pâtissier) : le rôle est ajouté,
//   le mot de passe n'est PAS modifié. Ajoutez --nouveau-mot-de-passe pour le changer.
// - Nouveau compte : le mot de passe est saisi au clavier, masqué, deux fois.
// - Le projet et l'e-mail sont affichés et doivent être confirmés avant toute écriture.
// - Le mot de passe et la clé service_role ne sont jamais affichés ni écrits nulle part.

import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";

function argument(nom) {
  const i = process.argv.indexOf(`--${nom}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
function quitter(message) {
  console.error(message);
  process.exit(1);
}

if (process.argv.includes("--mot-de-passe")) {
  quitter("--mot-de-passe n'est plus accepté (il resterait dans l'historique du terminal). Le mot de passe est demandé au clavier.");
}
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  quitter("Lancez ce script dans un terminal interactif : le mot de passe et la confirmation sont saisis au clavier.");
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !cle) quitter("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être définis dans .env.local.");
if (cle.startsWith("sb_publishable_") || cle === process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  quitter("SUPABASE_SERVICE_ROLE_KEY contient la clé publique (anon/publishable). Mettez la clé secrète : Supabase > Project Settings > API Keys.");
}

const hote = new URL(url).hostname;
const ref = hote.split(".")[0];
if (process.env.CONFIRMER_PROJET !== ref) {
  quitter(`Projet visé : ${hote}\nPar sécurité, relancez avec CONFIRMER_PROJET=${ref} si c'est bien le projet voulu.`);
}

const email = String(argument("email") ?? "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) quitter("Indiquez une adresse valide : --email vous@exemple.fr");
const changerMotDePasse = process.argv.includes("--nouveau-mot-de-passe");

async function demander(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

// Saisie masquée : rien n'est affiché à l'écran, rien n'est enregistré.
function demanderSecret(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    let saisie = "";
    const fin = () => {
      stdin.removeListener("data", lire);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
    };
    const lire = (morceau) => {
      for (const c of morceau) {
        if (c === "\r" || c === "\n") {
          fin();
          resolve(saisie);
          return;
        }
        if (c === "\u0003") {
          fin();
          process.exit(130);
        }
        if (c === "\u007f" || c === "\b") saisie = saisie.slice(0, -1);
        else saisie += c;
      }
    };
    stdin.on("data", lire);
  });
}

async function saisirMotDePasse() {
  for (let essai = 0; essai < 3; essai++) {
    const a = await demanderSecret("Mot de passe (12 caractères minimum, masqué) : ");
    if (a.length < 12) {
      console.error("Trop court : 12 caractères minimum.");
      continue;
    }
    const b = await demanderSecret("Confirmez le mot de passe : ");
    if (a === b) return a;
    console.error("Les deux saisies ne correspondent pas.");
  }
  quitter("Abandon : aucun changement effectué.");
}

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

// La table doit exister (migration 6) et la clé doit pouvoir la lire.
const { error: errTable } = await admin.from("plateforme_admins").select("user_id", { head: true, count: "exact" });
if (errTable) {
  quitter("Table plateforme_admins inaccessible : vérifiez la clé service_role et que la migration 20261204000006_beta.sql est appliquée.");
}

let utilisateur = await trouverUtilisateur();
const { data: dejaAdmin } = utilisateur
  ? await admin.from("plateforme_admins").select("role").eq("user_id", utilisateur.id).maybeSingle()
  : { data: null };

console.log("\nVérifiez avant de continuer :");
console.log(`  Projet Supabase : ${ref} (${hote})`);
console.log(`  E-mail          : ${email}`);
if (utilisateur) {
  console.log(`  Compte          : existant (créé le ${utilisateur.created_at?.slice(0, 10)})`);
  console.log(`  Mot de passe    : ${changerMotDePasse ? "sera remplacé (saisie masquée)" : "inchangé"}`);
  if (!utilisateur.email_confirmed_at) console.log("  Attention       : l'adresse de ce compte n'est pas encore confirmée.");
} else {
  console.log("  Compte          : nouveau (mot de passe à saisir, masqué)");
}
console.log(`  Rôle            : proprietaire${dejaAdmin ? ` (déjà ${dejaAdmin.role})` : ""}`);

if ((await demander("\nTapez OUI pour accorder le rôle administrateur : ")) !== "OUI") {
  quitter("Annulé : aucun changement effectué.");
}

if (!utilisateur) {
  const motDePasse = await saisirMotDePasse();
  const { data, error } = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
  if (error) throw error;
  utilisateur = data.user;
  console.log(`Compte créé : ${email}.`);
} else if (changerMotDePasse) {
  const motDePasse = await saisirMotDePasse();
  const { error } = await admin.auth.admin.updateUserById(utilisateur.id, { password: motDePasse });
  if (error) throw error;
  console.log(`Mot de passe remplacé pour ${email}.`);
}

const { error: errAdmin } = await admin
  .from("plateforme_admins")
  .upsert({ user_id: utilisateur.id, role: "proprietaire" }, { onConflict: "user_id" });
if (errAdmin) throw errAdmin;

// Relecture depuis la base pour confirmer l'attribution.
const { data: verif, error: errVerif } = await admin
  .from("plateforme_admins")
  .select("role, created_at")
  .eq("user_id", utilisateur.id)
  .maybeSingle();
if (errVerif || !verif) quitter("Le rôle n'a pas pu être relu : vérifiez dans Supabase (table plateforme_admins).");

console.log("\nCompte administrateur prêt (vérifié en base).");
console.log(`  E-mail  : ${email}`);
console.log(`  Rôle    : ${verif.role}`);
console.log(`  Projet  : ${ref}`);
console.log(`  Accès   : ${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/connexion?suivant=/admin`);
