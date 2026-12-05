import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Client anonyme sans session ni cookies, pour les pages publiques mises en cache
 * (accueil, annuaire, sitemap). Lecture seule, soumis aux mêmes règles RLS qu'un visiteur.
 */
export function createPublicClient() {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
