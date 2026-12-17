"use server";

import { redirect } from "next/navigation";
import { createSupabase } from "@/lib/supabase/server";

export async function login(_: string, formData: FormData): Promise<string> {
  const email = formData.get("email");
  const password = formData.get("password");
  const invalid = "E-mail ou senha inválidos.";

  if (
    typeof email !== "string" || email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== "string" || !password || password.length > 4096
  ) return invalid;

  const client = await createSupabase({ writable: true });
  if (!client) return "O acesso ainda precisa ser configurado.";

  const { data, error } = await client.supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return error.status === 0 || (error.status && error.status >= 500)
      ? "Não foi possível entrar agora. Tente novamente."
      : invalid;
  }
  if (data.user?.id !== client.ownerId) {
    await client.supabase.auth.signOut({ scope: "local" });
    return invalid;
  }

  redirect("/dashboard");
}

export async function logout(): Promise<string> {
  const client = await createSupabase({ writable: true });
  if (client) {
    const { error } = await client.supabase.auth.signOut({ scope: "local" });
    if (error && error.name !== "AuthSessionMissingError") {
      return "Não foi possível sair. Tente novamente.";
    }
  }
  redirect("/login");
}
