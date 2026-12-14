import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

/** Klient s oprávněními přihlášeného uživatele (respektuje RLS). */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Volání ze Server Component – cookies obnoví proxy.
        }
      },
    },
  });
}

/**
 * Administrátorský klient (obchází RLS). Používat JEN na serveru
 * pro systémové úlohy (webhooky, cron). Nikdy pro data od uživatele bez kontroly.
 */
export function createAdminClient() {
  const { url } = supabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("Chybí SUPABASE_SERVICE_ROLE_KEY.");
  return createPlainClient(url, serviceKey, { auth: { persistSession: false } });
}
