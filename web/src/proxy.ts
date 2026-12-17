import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig, sessionCookieOptions } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  const settings = getSupabaseConfig();
  let response = NextResponse.next({ request });

  if (settings) {
    const authHeaders = new Headers();
    const supabase = createServerClient(settings.url, settings.key, {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values, headers) {
          for (const { name, value } of values) request.cookies.set(name, value);

          const next = NextResponse.next({ request });
          for (const cookie of response.cookies.getAll()) next.cookies.set(cookie);
          for (const { name, value, options } of values) next.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers)) authHeaders.set(name, value);
          response = next;
        },
      },
    });

    // As páginas e ações verificam a identidade com getUser().
    await supabase.auth.getClaims();
    authHeaders.forEach((value, name) => response.headers.set(name, value));
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/login", "/dashboard", "/tarefas", "/calendario"] };
