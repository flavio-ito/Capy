import { createServerClient } from "@supabase/ssr";
import { cache } from "react";
import { cookies } from "next/headers";
import { getSupabaseConfig, sessionCookieOptions } from "./config";

export async function createSupabase({ writable = false } = {}) {
  const config = getSupabaseConfig();
  const store = await cookies();
  if (!config) return null;
  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: sessionCookieOptions,
    global: {
      fetch: async (input, init) => {
        if (process.env.PLANNER_PERF !== "1") return fetch(input, init);
        const url = new URL(input instanceof Request ? input.url : String(input));
        const service = url.pathname.startsWith("/auth/") ? "auth" : "database";
        const start = performance.now();
        try {
          return await fetch(input, init);
        } finally {
          // Never log tokens, query strings, or task contents.
          console.info(`[planner:perf] ${service} response headers: ${Math.round(performance.now() - start)}ms`);
        }
      },
    },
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

export const getAuthorizedSession = cache(async () => {
  const client = await createSupabase();
  if (!client) return null;

  const { data, error } = await client.supabase.auth.getUser();
  if (error?.name === "AuthRetryableFetchError" || (error?.status && error.status >= 500)) {
    throw new Error("Serviço de autenticação indisponível.");
  }
  if (error || data.user?.id !== client.ownerId) return null;

  return { supabase: client.supabase, user: data.user };
});
