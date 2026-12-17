import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig, sessionCookieOptions } from "./config";

export async function createSupabase({ writable = false } = {}) {
  const config = getSupabaseConfig();
  const store = await cookies();
  if (!config) return null;
  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        // O proxy persiste renovações de sessão durante a renderização.
        if (writable) {
          for (const { name, value, options } of values) {
            store.set(name, value, options);
          }
        }
      },
    },
  });

  return { supabase, ownerId: config.ownerId };
}

export async function getAuthorizedSession() {
  const client = await createSupabase();
  if (!client) return null;

  const { data, error } = await client.supabase.auth.getUser();
  if (error?.name === "AuthRetryableFetchError" || (error?.status && error.status >= 500)) {
    throw new Error("Serviço de autenticação indisponível.");
  }
  if (error || data.user?.id !== client.ownerId) return null;

  return { supabase: client.supabase, user: data.user };
}
